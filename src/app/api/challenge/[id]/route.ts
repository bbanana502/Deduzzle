import { getAuthInfo } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { jsonError, jsonNoStore } from "@/lib/server/http";
import { dailyNumber } from "@/lib/daily";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
type G = { id: string; user_id: string; nickname: string; status: string; hidden: boolean; digit_count: number; hint_level: string | null; score: number | null; wrong_guesses: number; extra_hints_used: number; created_at: string; finished_at: string | null; daily_day: string | null };
const COLS = "id, user_id, nickname, status, hidden, digit_count, hint_level, score, wrong_guesses, extra_hints_used, created_at, finished_at, daily_day";

/**
 * 친구 도전 링크(/c/<id>) 정보: 도전장을 보낸 사람의 기록과, 같은 문제에 도전한 사람들의 결과.
 * 정답·힌트는 내보내지 않는다. 다 푼(숨기지 않은) 판만.
 */
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!UUID.test(id)) return jsonError("없는 도전장이에요.", 404);
  const auth = await getAuthInfo();
  const admin = createAdminClient();
  const { data: g, error } = await admin.from("games").select(COLS).eq("id", id).maybeSingle<G>();
  if (error) return jsonError("도전 기능을 준비 중이에요.", 503);
  if (!g || g.status !== "won" || g.hidden) return jsonError("없는 도전장이에요.", 404);

  const { data: others } = await admin.from("games").select(COLS).eq("challenge_of", id).neq("status", "abandoned").limit(200).returns<G[]>();
  const summary = (x: G) => ({
    nickname: x.nickname,
    status: x.status,
    score: x.score === null ? null : Number(x.score),
    timeMs: x.finished_at ? Date.parse(x.finished_at) - Date.parse(x.created_at) : null,
    attempts: x.status === "won" ? x.wrong_guesses + 1 : x.wrong_guesses,
    extraHints: x.extra_hints_used,
    isMe: !!auth && x.user_id === auth.userId,
    gameId: x.id,
  });
  const mine = (others ?? []).find((x) => auth && x.user_id === auth.userId);
  return jsonNoStore({
    owner: { ...summary(g), username: null },
    digitCount: g.digit_count,
    hintLevel: g.hint_level ?? "few",
    dailyNumber: g.daily_day ? dailyNumber(g.daily_day) : null,
    isOwner: !!auth && g.user_id === auth.userId,
    me: mine ? summary(mine) : null,
    challengers: (others ?? [])
      .filter((x) => x.status === "won")
      .map(summary)
      .sort((a, b) => (b.score ?? 0) - (a.score ?? 0))
      .slice(0, 20),
  });
}
