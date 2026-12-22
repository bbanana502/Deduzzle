// 점수 공식 — 자릿수·힌트 양과 상관없이 모든 판을 같은 규칙으로 계산한다.
//
//   점수 = 100 × 자릿수 × 힌트 양 비율 × 시간 계수 × 감점 계수   (소수점 둘째 자리)
//
//   힌트 양 비율: 적음 1.0 · 보통 0.8 · 많음 0.6
//   시간 계수   : 0.5 + 기준시간 / (기준시간 + 걸린 시간)   → 0초 1.5, 기준시간 1.0, 아주 느리면 0.5에 가까워짐
//                 기준시간 = 자릿수 × 60초
//   감점 계수   : 0.90^오답 × 0.92^추가 힌트 × 0.95^원인 보기
//
// 시간이 ms 단위로 들어가서 같은 점수(동점)는 거의 나오지 않는다.
// supabase/migrations/0006 의 SQL 재계산식과 반드시 같게 유지할 것.

export type ScoreLevel = "few" | "normal" | "many";
/** 힌트 양에 따른 비율: 힌트가 많을수록 쉬우니 덜 준다 */
export const LEVEL_RATIO: Record<ScoreLevel, number> = { few: 1, normal: 0.8, many: 0.6 };

const BASE_PER_DIGIT = 100;
const PAR_MS_PER_DIGIT = 60_000;
const WRONG_FACTOR = 0.9;
const HINT_FACTOR = 0.92;
const CAUSE_FACTOR = 0.95;

function baseScore(digitCount: number, level: ScoreLevel = "few") {
  return digitCount * BASE_PER_DIGIT * (LEVEL_RATIO[level] ?? 1);
}

/** 기준시간보다 빠르면 1보다 크고 느리면 1보다 작다 (0.5 ~ 1.5) */
export function timeFactor(digitCount: number, timeMs: number) {
  const par = digitCount * PAR_MS_PER_DIGIT;
  return 0.5 + par / (par + Math.max(0, timeMs));
}

export function calculateScore(params: {
  digitCount: number;
  /** 시작부터 정답까지 걸린 시간 */
  timeMs: number;
  extraHintsUsed: number;
  wrongGuesses: number;
  /** 오답 원인을 본 횟수 */
  causeReveals?: number;
  level?: ScoreLevel;
}): number {
  const { digitCount, timeMs, extraHintsUsed, wrongGuesses, causeReveals = 0, level } = params;
  const raw =
    baseScore(digitCount, level) *
    timeFactor(digitCount, timeMs) *
    WRONG_FACTOR ** wrongGuesses *
    HINT_FACTOR ** extraHintsUsed *
    CAUSE_FACTOR ** causeReveals;
  return Math.round(raw * 100) / 100;
}

/** 점수 표시: 항상 소수점 둘째 자리까지 (예: 412.37) */
export function fmtScore(score: number | null | undefined) {
  return score === null || score === undefined ? "—" : Number(score).toFixed(2);
}

/** 화면에 보여줄 점수 규칙 (감점은 %로) */
export function scoreRules(digitCount: number, level: ScoreLevel = "few") {
  const pct = (f: number) => Math.round((1 - f) * 100);
  return {
    base: baseScore(digitCount, level),
    ratio: LEVEL_RATIO[level] ?? 1,
    parSeconds: (digitCount * PAR_MS_PER_DIGIT) / 1000,
    wrongPct: pct(WRONG_FACTOR),
    hintPct: pct(HINT_FACTOR),
    causePct: pct(CAUSE_FACTOR),
  };
}
