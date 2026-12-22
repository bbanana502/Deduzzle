import type { NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireAdminApi } from "@/lib/server/admin";
import { jsonError, jsonNoStore } from "@/lib/server/http";
import { MIN_DIGITS, MAX_DIGITS } from "@/lib/puzzle/constants";

const PAGE = 50;

type Row = {
  id: string;
  user_id: string;
  nickname: string;
  digit_count: number;
  hint_level: "few" | "normal" | "many";
  score: number;
  wrong_guesses: number;
  extra_hints_used: number;
  created_at: string;
  finished_at: string;
  hidden: boolean;
};

type Sort = "score" | "time" | "attempts" | "recent";
type Ranked = Row & { time_ms: number; attempts: number };

/** 공개 리더보드와 같은 순위 기준 (최신순은 순위 없이 시간 역순) */
const COMPARE: Record<Sort, (a: Ranked, b: Ranked) => number> = {
  score: (a, b) => Number(b.score) - Number(a.score) || a.time_ms - b.time_ms || a.attempts - b.attempts || a.finished_at.localeCompare(b.finished_at),
  time: (a, b) => a.time_ms - b.time_ms || Number(b.score) - Number(a.score) || a.finished_at.localeCompare(b.finished_at),
  attempts: (a, b) => a.attempts - b.attempts || a.time_ms - b.time_ms || Number(b.score) - Number(a.score) || a.finished_at.localeCompare(b.finished_at),
  recent: (a, b) => b.finished_at.localeCompare(a.finished_at),
};
/** 최근 기록 이 개수 안에서 순위를 매긴다 (공개 리더보드와 같음) */
const SCAN_LIMIT = 3000;

/**
 * 리더보드 관리용 기록 목록. 공개 리더보드처럼 순위로 본다.
 * 필터: digitCount, level, q(닉네임 일부), hidden(all | only | none), sort(score|time|attempts|recent), best=1(플레이어별 최고 기록만), offset
 * 순위(rank)는 숨기지 않은 기록끼리 매긴다 (숨긴 기록은 null) — 공개 리더보드의 "모든 판" 순위와 같다.
 */
export async function GET(request: NextRequest) {
  const { denied } = await requireAdminApi();
  if (denied) return denied;

  const sp = request.nextUrl.searchParams;
  const digitCount = Number(sp.get("digitCount"));
  const level = sp.get("level");
  const q = sp.get("q")?.trim().slice(0, 40);
  const hidden = sp.get("hidden");
  const sortParam = sp.get("sort");
  const sort: Sort = sortParam === "time" || sortParam === "attempts" || sortParam === "recent" ? sortParam : "score";
  const offset = Math.max(0, Number(sp.get("offset")) || 0);
  const bestOnly = sp.get("best") === "1";

  const admin = createAdminClient();
  let query = admin
    .from("games")
    .select("id, user_id, nickname, digit_count, hint_level, score, wrong_guesses, extra_hints_used, created_at, finished_at, hidden")
    .eq("status", "won")
    .order("finished_at", { ascending: false })
    .limit(SCAN_LIMIT);
  if (Number.isInteger(digitCount) && digitCount >= MIN_DIGITS && digitCount <= MAX_DIGITS) query = query.eq("digit_count", digitCount);
  if (level === "few" || level === "normal" || level === "many") query = query.eq("hint_level", level);
  if (hidden === "only") query = query.eq("hidden", true);
  if (hidden === "none") query = query.eq("hidden", false);

  const { data, error } = await query.returns<Row[]>();
  if (error) return jsonError("기록을 불러오지 못했어요.", 500);

  const sorted: Ranked[] = (data ?? [])
    .map((r) => ({
      ...r,
      time_ms: Math.max(0, new Date(r.finished_at).getTime() - new Date(r.created_at).getTime()),
      attempts: r.wrong_guesses + 1,
    }))
    .sort(COMPARE[sort]);
  // 순위는 공개 리더보드와 똑같이: 숨기지 않은 기록끼리, bestOnly면 플레이어마다 가장 좋은 기록 하나만.
  // 숨긴 기록은 순위 없이 맨 아래에. 검색 전에 매기므로 닉네임으로 찾아도 전체 중 몇 위인지 보인다.
  const seen = new Set<string>();
  const visible = sorted.filter((r) => !r.hidden && (!bestOnly || sort === "recent" || (seen.has(r.user_id) ? false : (seen.add(r.user_id), true))));
  const ranked = [
    ...visible.map((r, i) => ({ r, rank: sort === "recent" ? null : i + 1 })),
    ...sorted.filter((r) => r.hidden).map((r) => ({ r, rank: null as number | null })),
  ];
  const needle = q?.toLowerCase();
  const filtered = needle ? ranked.filter(({ r }) => r.nickname.toLowerCase().includes(needle)) : ranked;
  const rows = filtered.slice(offset, offset + PAGE);

  const ids = [...new Set(rows.map(({ r }) => r.user_id))];
  const { data: profiles } = ids.length
    ? await admin.from("profiles").select("id, username").in("id", ids).not("username", "is", null)
    : { data: [] as { id: string; username: string }[] };
  const nameOf = new Map((profiles ?? []).map((p) => [p.id as string, p.username as string]));

  return jsonNoStore({
    games: rows.map(({ r, rank }) => ({
      id: r.id,
      rank,
      nickname: r.nickname,
      username: nameOf.get(r.user_id) ?? null,
      digit_count: r.digit_count,
      hint_level: r.hint_level ?? "few",
      score: Number(r.score),
      attempts: r.attempts,
      extra_hints: r.extra_hints_used,
      time_ms: r.time_ms,
      finished_at: r.finished_at,
      hidden: r.hidden,
    })),
    total: filtered.length,
    nextOffset: offset + PAGE < filtered.length ? offset + PAGE : null,
  });
}
