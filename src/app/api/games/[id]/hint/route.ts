import { NextResponse } from "next/server";
import { getUserId } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { EXPIRED_MESSAGE, expireGame, isExpired } from "@/lib/server/playTtl";
import { drawExtraHint } from "@/lib/puzzle/engine";
import { askResultText, evaluateAsk, parseAsk } from "@/lib/puzzle/ask";
import type { GameRow } from "@/lib/supabase/types";
import { DUPLICATE_REQUEST, jsonError } from "@/lib/server/http";

type HintGame = Pick<GameRow, "user_id" | "status" | "digit_count" | "answer" | "hints" | "remaining_pool" | "extra_hints_used" | "created_at"> & { board_saved_at: string | null };

/**
 * 추가 힌트. 두 가지 방법이 있고 둘 다 "추가 힌트 1개"로 감점된다.
 * - body 없음 / { mode: "random" }: 남은 힌트 중 하나를 그대로 준다
 * - { mode: "ask", query }: 플레이어가 빈칸을 채운 조건이 참인지 거짓인지 알려준다
 */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const admin = createAdminClient();
  const { id } = await params;

  const [userId, body, { data: game, error }] = await Promise.all([
    getUserId(),
    request.json().catch(() => null),
    admin
      .from("games")
      .select("user_id, status, digit_count, answer, hints, remaining_pool, extra_hints_used, created_at, board_saved_at")
      .eq("id", id)
      .single<HintGame>(),
  ]);

  if (!userId) {
    return NextResponse.json({ error: "로그인이 필요합니다." }, { status: 401 });
  }
  if (error || !game || game.user_id !== userId) {
    return NextResponse.json({ error: "게임을 찾을 수 없습니다." }, { status: 404 });
  }
  if (game.status !== "playing") {
    return NextResponse.json({ error: "이미 종료된 게임입니다." }, { status: 400 });
  }
  if (isExpired(game)) {
    await expireGame(admin, id);
    return NextResponse.json({ error: EXPIRED_MESSAGE }, { status: 410 });
  }

  let text: string;
  let truth: boolean | undefined;
  let update: Partial<GameRow>;

  if (body?.mode === "ask") {
    const query = parseAsk(body.query, game.digit_count);
    if (!query) {
      return NextResponse.json({ error: "조건의 빈칸을 올바르게 채워주세요." }, { status: 400 });
    }
    truth = evaluateAsk(query, game.answer);
    text = askResultText(query, truth, game.digit_count);
    update = { hints: [...game.hints, { kind: "asked", text, query, truth } as never] };
  } else {
    const { hint, remainingPool } = drawExtraHint(game.remaining_pool);
    if (!hint) {
      return NextResponse.json({ error: "더 이상 제공할 힌트가 없습니다." }, { status: 400 });
    }
    text = hint.text;
    update = { hints: [...game.hints, hint], remaining_pool: remainingPool };
  }

  // 읽었을 때 값 그대로일 때만 저장한다: 힌트 요청이 동시에 두 번 와도 감점은 한 번만
  const { data: saved, error: updateError } = await admin
    .from("games")
    .update({ ...update, extra_hints_used: game.extra_hints_used + 1 })
    .eq("id", id)
    .eq("status", "playing")
    .eq("extra_hints_used", game.extra_hints_used)
    .select("id");

  if (updateError) {
    return NextResponse.json({ error: "힌트 요청에 실패했습니다." }, { status: 500 });
  }
  if (!saved?.length) return jsonError(DUPLICATE_REQUEST, 409);

  return NextResponse.json({ text, truth });
}
