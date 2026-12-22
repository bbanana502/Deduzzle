import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getAuthInfo } from "@/lib/supabase/server";
import { MIN_DIGITS, MAX_DIGITS } from "@/lib/puzzle/engine";
import { gameConfig } from "@/lib/env";

type Row = {
  user_id: string;
  nickname: string;
  digit_count: number;
  hint_level?: "few" | "normal" | "many";
  score: number;
  wrong_guesses: number;
  extra_hints_used: number;
  created_at: string;
  finished_at: string;
};

type Sort = "score" | "time" | "attempts";
type Level = "few" | "normal" | "many";
type Entry = {
  user_id: string;
  nickname: string;
  digit_count: number;
  hint_level: Level;
  score: number;
  attempts: number;
  extra_hints: number;
  time_ms: number;
  finished_at: string;
};

/** 최근 기록 이 개수 안에서 순위를 매긴다 (시간·시도 정렬은 계산값이라 DB 정렬 대신 여기서) */
const SCAN_LIMIT = 3000;
const PAGE_LIMIT = 100;

/**
 * 순위 기준. 앞 기준이 같으면 다음 기준으로 가른다.
 * - 점수: 점수 높은 순 → 빨리 푼 순 → 시도 적은 순 → 먼저 푼 순
 * - 시간: 빨리 푼 순 → 점수 높은 순 → 먼저 푼 순
 * - 시도: 시도 적은 순 → 빨리 푼 순 → 점수 높은 순 → 먼저 푼 순
 */
const COMPARE: Record<Sort, (a: Entry, b: Entry) => number> = {
  score: (a, b) => b.score - a.score || a.time_ms - b.time_ms || a.attempts - b.attempts || a.finished_at.localeCompare(b.finished_at),
  time: (a, b) => a.time_ms - b.time_ms || b.score - a.score || a.finished_at.localeCompare(b.finished_at),
  attempts: (a, b) => a.attempts - b.attempts || a.time_ms - b.time_ms || b.score - a.score || a.finished_at.localeCompare(b.finished_at),
};

/**
 * 랭킹. 점수 공식이 모든 조건에 같아서 자릿수·힌트 양을 섞어도(전체) 비교할 수 있다.
 * - digitCount(3~8 또는 all, 기본 5), level(few|normal|many|all, 기본 few), sort(score|time|attempts)
 * - best=0 이면 모든 판, 기본은 플레이어마다 가장 좋은 기록 하나만
 * - full=1 이면 리더보드 페이지용(최대 100위 + 내 순위), 아니면 홈 카드용 상위 몇 개(캐시)
 */
export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams;
  // "all" = 전체. 점수 공식이 자릿수·힌트 양과 상관없이 같아서 함께 순위를 매길 수 있다
  const allDigits = sp.get("digitCount") === "all";
  const digitCount = allDigits ? 0 : Number(sp.get("digitCount") ?? 5);
  const levelParam = sp.get("level");
  const level: Level | "all" =
    levelParam === "all" ? "all" : levelParam === "normal" || levelParam === "many" ? levelParam : "few";
  const sort: Sort = sp.get("sort") === "time" || sp.get("sort") === "attempts" ? (sp.get("sort") as Sort) : "score";
  const bestOnly = sp.get("best") !== "0";
  const full = sp.get("full") === "1";

  if (!allDigits && (!Number.isInteger(digitCount) || digitCount < MIN_DIGITS || digitCount > MAX_DIGITS)) {
    return NextResponse.json({ error: "잘못된 자릿수입니다." }, { status: 400 });
  }

  const admin = createAdminClient();
  const base = "user_id, nickname, digit_count, score, wrong_guesses, extra_hints_used, created_at, finished_at";
  const query = (cols: string, withLevel: boolean) => {
    let q = admin.from("games").select(cols).eq("status", "won").eq("hidden", false);
    if (!allDigits) q = q.eq("digit_count", digitCount);
    if (withLevel && level !== "all") q = q.eq("hint_level", level);
    return q.order("finished_at", { ascending: false }).limit(SCAN_LIMIT).returns<Row[]>();
  };
  let { data, error } = await query(`${base}, hint_level`, true);
  // hint_level 칸이 아직 없는 DB면 힌트 양 구분 없이
  let levelSupported = true;
  if (error?.code === "42703") {
    levelSupported = false;
    ({ data, error } = await query(base, false));
  }
  if (error) return NextResponse.json({ error: "랭킹 조회에 실패했습니다." }, { status: 500 });

  let entries: Entry[] = (data ?? []).map((r) => ({
    user_id: r.user_id,
    nickname: r.nickname,
    digit_count: r.digit_count,
    hint_level: r.hint_level ?? "few",
    score: Number(r.score),
    attempts: r.wrong_guesses + 1,
    extra_hints: r.extra_hints_used,
    time_ms: Math.max(0, new Date(r.finished_at).getTime() - new Date(r.created_at).getTime()),
    finished_at: r.finished_at,
  }));
  entries.sort(COMPARE[sort]);
  if (bestOnly) {
    const seen = new Set<string>();
    entries = entries.filter((e) => (seen.has(e.user_id) ? false : (seen.add(e.user_id), true)));
  }

  // 내 순위 (리더보드 페이지에서만, 100위 밖이어도)
  const auth = full ? await getAuthInfo() : null;
  const myIndex = auth ? entries.findIndex((e) => e.user_id === auth.userId) : -1;

  const top = entries.slice(0, full ? PAGE_LIMIT : gameConfig.leaderboardLimit);
  const shown = myIndex >= top.length ? [...top, entries[myIndex]] : top;

  // 계정이 있는 플레이어는 프로필로 이동할 수 있게 계정 이름을 붙인다 (user_id는 내보내지 않음)
  const ids = [...new Set(shown.map((e) => e.user_id))];
  const { data: profiles } = ids.length
    ? await admin.from("profiles").select("id, username").in("id", ids).not("username", "is", null)
    : { data: [] as { id: string; username: string }[] };
  const nameOf = new Map((profiles ?? []).map((p) => [p.id as string, p.username as string]));
  const toPublic = (e: Entry, rank: number) => {
    const { user_id, ...rest } = e;
    return { ...rest, rank, username: nameOf.get(user_id) ?? null, isMe: !!auth && user_id === auth.userId };
  };

  const body = {
    entries: top.map((e, i) => toPublic(e, i + 1)),
    me: myIndex >= 0 ? toPublic(entries[myIndex], myIndex + 1) : null,
    total: entries.length,
    sort,
    level,
    levelSupported,
  };

  // 홈 카드(공개, 모두 같음)는 CDN에 잠깐 캐시, 리더보드 페이지는 "내 순위"가 들어가므로 캐시하지 않음
  const ttl = gameConfig.leaderboardCacheSeconds;
  return NextResponse.json(body, {
    headers: {
      "Cache-Control": full ? "private, no-store" : ttl > 0 ? `public, s-maxage=${ttl}, stale-while-revalidate=${ttl * 4}` : "no-store",
    },
  });
}
