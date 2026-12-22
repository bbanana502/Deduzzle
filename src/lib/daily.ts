import { kstDay } from "./dashboard";

/** 오늘의 퍼즐 설정 (모두 같은 문제) */
export const DAILY_DIGITS = 4;
export const DAILY_LEVEL = "normal" as const;
/** #1 이 되는 날 */
export const DAILY_EPOCH = "2026-12-22";

/** 오늘(한국 시간) 날짜 키 */
export function todayKey(now = new Date()) {
  return kstDay(now);
}

/** 날짜 → 오늘의 퍼즐 번호 (#1부터) */
export function dailyNumber(day: string) {
  const ms = Date.parse(`${day}T00:00:00Z`) - Date.parse(`${DAILY_EPOCH}T00:00:00Z`);
  return Math.floor(ms / 86_400_000) + 1;
}

/** 공유 문구: 정답은 넣지 않는다 */
export function shareText(input: { daily?: number | null; digits: number; attempts: number; timeMs: number; score: number }) {
  const s = Math.round(input.timeMs / 1000);
  const time = s >= 60 ? `${Math.floor(s / 60)}분 ${s % 60}초` : `${s}초`;
  const head = input.daily ? `Deduzzle 오늘의 퍼즐 #${input.daily}` : `Deduzzle ${input.digits}자리 퍼즐`;
  return `${head}\n시도 ${input.attempts}회 · ${time} · ${input.score.toFixed(2)}점\n같은 문제 풀어 볼래?`;
}
