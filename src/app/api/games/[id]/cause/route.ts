import { NextResponse } from "next/server";
import { getUserId } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { EXPIRED_MESSAGE, expireGame, isExpired } from "@/lib/server/playTtl";
import { causeText, type StoredHint } from "@/lib/puzzle/cause";
import type { GameRow } from "@/lib/supabase/types";
import { DUPLICATE_REQUEST, jsonError } from "@/lib/server/http";

type CauseGame = Pick<GameRow, "user_id" | "status" | "created_at"> & { board_saved_at: string | null; hints: StoredHint[]; cause_reveals: number };

/**
 * 오답 원인 보기: body { attemptId }. 그 틀린 답이 어긋나는 힌트 하나를 알려주고 1번 감점한다.
 * 이미 본 원인은 감점 없이 그대로 다시 준다.
 */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const admin = createAdminClient();
  const { id } = await params;

  const [userId, body, { data: game, error }] = await Promise.all([
    getUserId(),
    request.json().catch(() => null),
    admin.from("games").select("user_id, status, hints, cause_reveals, created_at, board_saved_at").eq("id", id).single<CauseGame>(),
  ]);

  if (!userId) return jsonError("로그인이 필요합니다.", 401);
  if (error?.code === "42703") return jsonError("원인 보기 기능을 준비 중이에요.", 503);
  if (error || !game || game.user_id !== userId) return jsonError("게임을 찾을 수 없습니다.", 404);
  if (game.status !== "playing") return jsonError("이미 종료된 게임입니다.", 400);
  if (isExpired(game)) {
    await expireGame(admin, id);
    return jsonError(EXPIRED_MESSAGE, 410);
  }

  const attemptId = typeof body?.attemptId === "string" ? body.attemptId : null;
  if (!attemptId) return jsonError("어느 시도인지 알려주세요.", 400);

  const { data: attempt } = await admin
    .from("attempts")
    .select("guess, is_correct, cause")
    .eq("id", attemptId)
    .eq("game_id", id)
    .maybeSingle<{ guess: number[]; is_correct: boolean; cause: string | null }>();
  if (!attempt || attempt.is_correct) return jsonError("틀린 시도를 찾을 수 없습니다.", 404);
  if (attempt.cause) return NextResponse.json({ cause: attempt.cause, charged: false });

  // 지금까지 받은 힌트(추가 힌트 포함) 기준으로 원인을 찾는다
  const cause = causeText(game.hints, attempt.guess);

  // 읽었을 때 값 그대로일 때만 감점: 동시에 두 번 눌러도 한 번만 깎인다
  const { data: charged } = await admin
    .from("games")
    .update({ cause_reveals: game.cause_reveals + 1 })
    .eq("id", id)
    .eq("status", "playing")
    .eq("cause_reveals", game.cause_reveals)
    .select("id");
  if (!charged?.length) return jsonError(DUPLICATE_REQUEST, 409);

  await admin.from("attempts").update({ cause }).eq("id", attemptId).is("cause", null);
  return NextResponse.json({ cause, charged: true });
}
