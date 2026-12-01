import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { MIN_DIGITS, MAX_DIGITS } from "@/lib/puzzle/engine";
import { gameConfig } from "@/lib/env";

type Row = {
  user_id: string;
  nickname: string;
  digit_count: number;
  difficulty: "easy" | "hard";
  score: number;
  wrong_guesses: number;
  extra_hints_used: number;
  created_at: string;
  finished_at: string;
};

type LeaderboardSort = "score" | "attempts" | "time";
const SORTS: LeaderboardSort[] = ["score", "attempts", "time"];
/** 정렬마다 "좋은 기록"이 위로 오는 기본 방향: 점수는 높은 순, 시도·시간은 적은 순 */
const DEFAULT_ASC: Record<LeaderboardSort, boolean> = { score: false, attempts: true, time: true };
/** 시간·시도 정렬은 DB에서 바로 못 하므로 최근 기록 이 개수 안에서 정렬한다 */
const SCAN_LIMIT = 2000;
const PAGE_LIMIT = 100;

/**
 * 랭킹.
 * - digitCount: 자릿수 필터 (없으면 전체)
 * - sort: score(점수) | attempts(시도 횟수) | time(걸린 시간), order: asc | desc
 * - full=1 이면 리더보드 페이지용으로 최대 100개 + 시도·시간까지, 아니면 기존처럼 점수 상위 몇 개
 */
export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams;
  const digitCountParam = sp.get("digitCount");
  const digitCount = digitCountParam === null || digitCountParam === "" ? null : Number(digitCountParam);
  const sort: LeaderboardSort = SORTS.includes(sp.get("sort") as LeaderboardSort) ? (sp.get("sort") as LeaderboardSort) : "score";
  const order = sp.get("order");
  const asc = order === "asc" ? true : order === "desc" ? false : DEFAULT_ASC[sort];
  const full = sp.get("full") === "1";

  if (digitCount !== null && (!Number.isInteger(digitCount) || digitCount < MIN_DIGITS || digitCount > MAX_DIGITS)) {
    return NextResponse.json({ error: "잘못된 자릿수입니다." }, { status: 400 });
  }

  let query = createAdminClient()
    .from("games")
    .select("user_id, nickname, digit_count, difficulty, score, wrong_guesses, extra_hints_used, created_at, finished_at")
    .eq("status", "won");
  if (digitCount !== null) query = query.eq("digit_count", digitCount);

  query =
    sort === "score"
      ? query.order("score", { ascending: asc }).order("finished_at", { ascending: true }).limit(full ? PAGE_LIMIT : gameConfig.leaderboardLimit)
      : query.order("finished_at", { ascending: false }).limit(SCAN_LIMIT);

  const { data, error } = await query.returns<Row[]>();
  if (error) {
    return NextResponse.json({ error: "랭킹 조회에 실패했습니다." }, { status: 500 });
  }

  let entries = (data ?? []).map((r) => ({
    user_id: r.user_id,
    nickname: r.nickname,
    digit_count: r.digit_count,
    difficulty: r.difficulty,
    score: r.score,
    attempts: r.wrong_guesses + 1,
    extra_hints: r.extra_hints_used,
    time_ms: Math.max(0, new Date(r.finished_at).getTime() - new Date(r.created_at).getTime()),
    finished_at: r.finished_at,
  }));

  if (sort !== "score") {
    const key = sort === "attempts" ? "attempts" : "time_ms";
    const dir = asc ? 1 : -1;
    // 같으면 점수 높은 순
    entries.sort((a, b) => (a[key] - b[key]) * dir || b.score - a.score);
    entries = entries.slice(0, full ? PAGE_LIMIT : gameConfig.leaderboardLimit);
  }

  // 계정이 있는 플레이어는 프로필로 이동할 수 있게 계정 이름을 붙인다 (user_id는 내보내지 않음)
  const ids = [...new Set(entries.map((e) => e.user_id))];
  const { data: profiles } = ids.length
    ? await createAdminClient().from("profiles").select("id, username").in("id", ids).not("username", "is", null)
    : { data: [] as { id: string; username: string }[] };
  const nameOf = new Map((profiles ?? []).map((p) => [p.id as string, p.username as string]));
  const publicEntries = entries.map(({ user_id, ...e }) => ({ ...e, username: nameOf.get(user_id) ?? null }));

  // 랭킹은 모두에게 같은 공개 데이터라 CDN(Vercel Edge)에 잠깐 캐시해 DB 부하와 응답 시간을 줄인다.
  const ttl = gameConfig.leaderboardCacheSeconds;
  return NextResponse.json(
    { entries: publicEntries, sort, order: asc ? "asc" : "desc" },
    {
      headers: {
        "Cache-Control": ttl > 0 ? `public, s-maxage=${ttl}, stale-while-revalidate=${ttl * 4}` : "no-store",
      },
    }
  );
}
