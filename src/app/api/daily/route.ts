import { getAuthInfo } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { jsonNoStore } from "@/lib/server/http";
import { DAILY_DIGITS, DAILY_LEVEL, dailyNumber, todayKey } from "@/lib/daily";

type Row = { id: string; user_id: string; nickname: string; score: number; wrong_guesses: number; created_at: string; finished_at: string; status: string };

/**
 * 오늘의 퍼즐 정보: 번호 · 설정 · 푼 사람 수 · 오늘 순위(상위 10) · 내 상태.
 * 문제 자체(힌트·정답)는 게임을 시작해야 받는다.
 */
export async function GET() {
  const day = todayKey();
  const auth = await getAuthInfo();
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("games")
    .select("id, user_id, nickname, score, wrong_guesses, created_at, finished_at, status")
    .eq("daily_day", day)
    .neq("status", "abandoned")
    .eq("hidden", false)
    .limit(5000)
    .returns<Row[]>();
  // 0012 마이그레이션 전이면 오늘의 퍼즐 없이
  if (error) return jsonNoStore({ ready: false, day, number: dailyNumber(day) });

  const rows = data ?? [];
  const won = rows
    .filter((r) => r.status === "won" && r.finished_at)
    .map((r) => ({ ...r, score: Number(r.score), timeMs: Date.parse(r.finished_at) - Date.parse(r.created_at), attempts: r.wrong_guesses + 1 }))
    .sort((a, b) => b.score - a.score || a.timeMs - b.timeMs);
  const mine = auth ? rows.find((r) => r.user_id === auth.userId) : undefined;
  const myRank = mine && mine.status === "won" ? won.findIndex((r) => r.id === mine.id) + 1 : null;

  const ids = [...new Set(won.slice(0, 10).map((r) => r.user_id))];
  const { data: profiles } = ids.length
    ? await admin.from("profiles").select("id, username").in("id", ids).not("username", "is", null)
    : { data: [] as { id: string; username: string }[] };
  const nameOf = new Map((profiles ?? []).map((p) => [p.id as string, p.username as string]));

  return jsonNoStore({
    ready: true,
    day,
    number: dailyNumber(day),
    digitCount: DAILY_DIGITS,
    hintLevel: DAILY_LEVEL,
    players: rows.length,
    solved: won.length,
    top: won.slice(0, 10).map((r, i) => ({
      rank: i + 1,
      nickname: r.nickname,
      username: nameOf.get(r.user_id) ?? null,
      score: r.score,
      timeMs: r.timeMs,
      attempts: r.attempts,
      isMe: !!auth && r.user_id === auth.userId,
    })),
    me: mine
      ? { gameId: mine.id, status: mine.status, score: mine.status === "won" ? Number(mine.score) : null, rank: myRank }
      : null,
  });
}
