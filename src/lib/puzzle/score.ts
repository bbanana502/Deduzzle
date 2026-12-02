const BASE_PER_DIGIT = 100;
const EXTRA_HINT_PENALTY = 15;
const WRONG_GUESS_PENALTY = 10;
const MIN_SCORE = 10;

export type ScoreLevel = "few" | "normal" | "many";
/** 힌트 양에 따른 기본 점수 비율: 힌트가 많을수록 쉬우니 기본 점수를 덜 준다 */
export const LEVEL_RATIO: Record<ScoreLevel, number> = { few: 1, normal: 0.8, many: 0.6 };

function baseScore(digitCount: number, level: ScoreLevel = "few") {
  return Math.round(digitCount * BASE_PER_DIGIT * (LEVEL_RATIO[level] ?? 1));
}

export function calculateScore(params: {
  digitCount: number;
  extraHintsUsed: number;
  wrongGuesses: number;
  level?: ScoreLevel;
}): number {
  const { digitCount, extraHintsUsed, wrongGuesses, level } = params;
  const base = baseScore(digitCount, level);
  const penalty = extraHintsUsed * EXTRA_HINT_PENALTY + wrongGuesses * WRONG_GUESS_PENALTY;
  return Math.max(MIN_SCORE, base - penalty);
}

/** 화면에 보여줄 점수 규칙 */
export function scoreRules(digitCount: number, level: ScoreLevel = "few") {
  return {
    base: baseScore(digitCount, level),
    ratio: LEVEL_RATIO[level] ?? 1,
    hintPenalty: EXTRA_HINT_PENALTY,
    wrongPenalty: WRONG_GUESS_PENALTY,
    min: MIN_SCORE,
  };
}
