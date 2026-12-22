// 점수 공식 — 자릿수·힌트 양과 상관없이 모든 판을 같은 규칙으로 계산한다.
//
//   점수 = 100 × 자릿수 × 힌트 양 비율 × 시간 계수 × 감점 계수   (소수점 둘째 자리)
//
//   힌트 양 비율: 적음 1.0 · 보통 0.8 · 많음 0.6
//   시간 계수   : 0.5 + 기준시간 / (기준시간 + 걸린 시간)   → 0초 1.5, 기준시간 1.0, 아주 느리면 0.5에 가까워짐
//                 기준시간 = 자릿수 × 60초
//   감점 계수   : (오답마다 1 − 감점) × 0.92^추가 힌트 × 0.95^원인 보기
//                 오답 감점 = 4% + 6% × (틀린 자리 비율)  → 하나도 못 맞히면 10%, 정답에 가까울수록 4%에 가까워짐
//                 (게임 중에는 가까운 정도를 알려주지 않으려고 10%로 보여주고, 정답을 맞히면 실제 값으로 계산)
//
// 시간이 ms 단위로 들어가서 같은 점수(동점)는 거의 나오지 않는다.
// supabase/migrations/0009 의 SQL 재계산식과 반드시 같게 유지할 것.

export type ScoreLevel = "few" | "normal" | "many";
/** 힌트 양에 따른 비율: 힌트가 많을수록 쉬우니 덜 준다 */
export const LEVEL_RATIO: Record<ScoreLevel, number> = { few: 1, normal: 0.8, many: 0.6 };

const BASE_PER_DIGIT = 100;
const PAR_MS_PER_DIGIT = 60_000;
/** 오답 감점: 최소(거의 정답) ~ 최대(하나도 못 맞힘) */
const WRONG_MIN = 0.04;
const WRONG_SPAN = 0.06;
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

/** 틀린 답이 정답에 얼마나 가까운지: 자리까지 맞은 칸의 비율 (0~1) */
export function closeness(guess: number[], answer: number[]) {
  if (!answer.length) return 0;
  return guess.filter((d, i) => d === answer[i]).length / answer.length;
}

/** 오답 하나의 감점 계수 (가까울수록 1에 가까움) */
export function wrongFactor(close = 0) {
  return 1 - (WRONG_MIN + WRONG_SPAN * (1 - Math.min(1, Math.max(0, close))));
}

export function calculateScore(params: {
  digitCount: number;
  /** 시작부터 정답까지 걸린 시간 */
  timeMs: number;
  extraHintsUsed: number;
  /** 틀린 횟수 (wrongCloseness가 없을 때: 모두 하나도 못 맞힌 것으로 = 가장 큰 감점) */
  wrongGuesses: number;
  /** 틀린 답마다 정답에 가까운 정도 (0~1). 정답을 맞힌 뒤 서버에서만 넘긴다 */
  wrongCloseness?: number[];
  /** 오답 원인을 본 횟수 */
  causeReveals?: number;
  level?: ScoreLevel;
}): number {
  const { digitCount, timeMs, extraHintsUsed, wrongGuesses, wrongCloseness, causeReveals = 0, level } = params;
  const wrong = (wrongCloseness ?? Array<number>(wrongGuesses).fill(0)).reduce((f, c) => f * wrongFactor(c), 1);
  const raw =
    baseScore(digitCount, level) *
    timeFactor(digitCount, timeMs) *
    wrong *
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
    wrongPct: pct(wrongFactor(0)),
    wrongMinPct: Math.round(WRONG_MIN * 100),
    hintPct: pct(HINT_FACTOR),
    causePct: pct(CAUSE_FACTOR),
  };
}
