import "server-only";
import type { createAdminClient } from "@/lib/supabase/admin";
import { generatePuzzle, type HintLevel } from "@/lib/puzzle/engine";
import type { HintSpec } from "@/lib/puzzle/types";
import { DAILY_DIGITS, DAILY_LEVEL } from "@/lib/daily";

type Admin = ReturnType<typeof createAdminClient>;

/** 여러 사람이 같은 문제를 풀기 위한 원본: 오늘의 퍼즐 또는 친구가 푼 판 */
export type SourcePuzzle = {
  digitCount: number;
  hintLevel: HintLevel;
  answer: number[];
  /** 처음에 주는 힌트 (추가 힌트·조건 질문 제외) */
  hints: HintSpec[];
  remainingPool: HintSpec[];
};

/** 오늘의 퍼즐: 그날 처음 요청이 오면 만들어 저장한다 (동시에 와도 하나만 남는다) */
export async function getDailyPuzzle(admin: Admin, day: string): Promise<SourcePuzzle | null> {
  const read = () =>
    admin.from("daily_puzzles").select("digit_count, hint_level, answer, hints, remaining_pool").eq("day", day).maybeSingle<{
      digit_count: number;
      hint_level: HintLevel;
      answer: number[];
      hints: HintSpec[];
      remaining_pool: HintSpec[];
    }>();
  let { data } = await read();
  if (!data) {
    const p = generatePuzzle(DAILY_DIGITS, 1, undefined, DAILY_LEVEL);
    await admin
      .from("daily_puzzles")
      .upsert({ day, digit_count: DAILY_DIGITS, hint_level: DAILY_LEVEL, answer: p.answer, hints: p.hints, remaining_pool: p.remainingPool }, { onConflict: "day", ignoreDuplicates: true });
    ({ data } = await read());
  }
  if (!data) return null;
  return { digitCount: data.digit_count, hintLevel: data.hint_level, answer: data.answer, hints: data.hints, remainingPool: data.remaining_pool };
}

/**
 * 친구 도전: 다 푼(숨기지 않은) 판의 문제를 그대로 가져온다.
 * 그 판에서 추가로 받은 힌트는 빼고(처음 힌트만), 일반 추가 힌트는 다시 힌트 풀로 돌려놓는다.
 */
export async function getChallengeSource(admin: Admin, gameId: string): Promise<(SourcePuzzle & { dailyDay: string | null }) | null> {
  const { data: g } = await admin
    .from("games")
    .select("status, hidden, digit_count, hint_level, answer, hints, remaining_pool, extra_hints_used, daily_day")
    .eq("id", gameId)
    .maybeSingle<{
      status: string;
      hidden: boolean;
      digit_count: number;
      hint_level: HintLevel | null;
      answer: number[];
      hints: (HintSpec | { kind: "asked" })[];
      remaining_pool: HintSpec[];
      extra_hints_used: number;
      daily_day: string | null;
    }>();
  if (!g || g.status !== "won" || g.hidden) return null;
  const base = g.hints.slice(0, g.hints.length - g.extra_hints_used) as HintSpec[];
  const extras = g.hints.slice(g.hints.length - g.extra_hints_used).filter((h): h is HintSpec => h.kind !== "asked");
  return {
    digitCount: g.digit_count,
    hintLevel: g.hint_level ?? "few",
    answer: g.answer,
    hints: base,
    remainingPool: [...g.remaining_pool, ...extras],
    dailyDay: g.daily_day,
  };
}

/** 문제 만들기로 만든 문제 */
export async function getCustomSource(admin: Admin, id: string): Promise<(SourcePuzzle & { creatorId: string }) | null> {
  const { data } = await admin
    .from("custom_puzzles")
    .select("creator_id, hidden, digit_count, hint_level, answer, hints, remaining_pool")
    .eq("id", id)
    .maybeSingle<{ creator_id: string; hidden: boolean; digit_count: number; hint_level: HintLevel; answer: number[]; hints: HintSpec[]; remaining_pool: HintSpec[] }>();
  if (!data || data.hidden) return null;
  return { creatorId: data.creator_id, digitCount: data.digit_count, hintLevel: data.hint_level, answer: data.answer, hints: data.hints, remainingPool: data.remaining_pool };
}
