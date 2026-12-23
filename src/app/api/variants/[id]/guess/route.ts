import { getAuthInfo } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { jsonError, jsonNoStore } from "@/lib/server/http";
import { ENGINES } from "@/lib/variants";
import { variantScore } from "@/lib/variants/meta";
import { EXPIRED_MESSAGE, isExpired } from "@/lib/server/playTtl";
import { VARIANT_COLS, type VariantRow } from "@/lib/server/variantGames";

/** 답 제출: { guess }. 형식만 틀린 경우(retry)는 감점하지 않는다 */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [auth, body] = await Promise.all([getAuthInfo(), request.json().catch(() => null)]);
  if (!auth) return jsonError("로그인이 필요합니다.", 401);
  const admin = createAdminClient();
  const { data: g } = await admin.from("variant_games").select(VARIANT_COLS).eq("id", id).eq("user_id", auth.userId).maybeSingle<VariantRow>();
  if (!g) return jsonError("없는 판이에요.", 404);
  if (g.status !== "playing") return jsonError("이미 끝난 판이에요.", 409);
  if (isExpired(g)) {
    await admin.from("variant_games").update({ status: "abandoned", finished_at: new Date().toISOString() }).eq("id", id).eq("status", "playing");
    return jsonError(EXPIRED_MESSAGE, 410);
  }

  const engine = ENGINES[g.kind];
  const guess = engine.parseGuess(g.puzzle, body?.guess);
  if (guess === null) return jsonError("답 형식이 맞지 않아요.", 400);
  const r = engine.check(g.puzzle, g.secret, guess);
  if (r.retry) return jsonNoStore({ correct: false, retry: r.retry, wrongCount: g.wrongs.length });

  if (!r.correct) {
    const wrongs = [...g.wrongs, Math.round(r.closeness * 1000) / 1000];
    // 동시에 두 번 제출해도 한 번만 반영 (wrongs 길이로 확인)
    const { data } = await admin.from("variant_games").update({ wrongs }).eq("id", id).eq("status", "playing").filter("wrongs", "eq", JSON.stringify(g.wrongs)).select("id");
    return jsonNoStore({ correct: false, wrongCount: data?.length ? wrongs.length : g.wrongs.length });
  }

  const finishedAt = new Date();
  const score = variantScore(g.kind, g.level, finishedAt.getTime() - Date.parse(g.created_at), g.wrongs);
  const { data } = await admin.from("variant_games").update({ status: "won", score, finished_at: finishedAt.toISOString() }).eq("id", id).eq("status", "playing").select("id");
  if (!data?.length) return jsonError("이미 끝난 판이에요.", 409);
  return jsonNoStore({ correct: true, score, timeMs: finishedAt.getTime() - Date.parse(g.created_at), wrongCount: g.wrongs.length, answer: engine.reveal(g.puzzle, g.secret) });
}
