import type { Digits, HintSpec, AttemptReview, CellFeedback } from "./types";
import { randomAnswer, isUnique } from "./solver";
import { buildHintPool, hintStrength, shuffle } from "./hints";

export { MIN_DIGITS, MAX_DIGITS } from "./constants";

export interface GenerateResult {
  answer: Digits;
  /** 게임 시작 시 공개되는 힌트 */
  hints: HintSpec[];
  /** 아직 사용하지 않은 나머지 힌트 (추가 힌트 요청 시 앞에서부터 꺼내 씀) */
  remainingPool: HintSpec[];
  /** 유일한 정답에 꼭 필요한 최소 힌트 개수 */
  minimumRequired: number;
}

interface Candidate {
  answer: Digits;
  hints: HintSpec[];
  pool: HintSpec[];
  difficulty: number;
}

/** 자릿수별로 "이 정도는 엮어야 풀리게" 만들고 싶은 최소 힌트 수 */
function targetHintCount(digitCount: number): number {
  return digitCount + 3;
}

/** 약한 힌트가 앞에 오도록 섞는다 (강도 + 무작위 흔들기). */
function weakFirst(pool: HintSpec[]): HintSpec[] {
  return pool
    .map((h) => ({ h, key: hintStrength(h) + Math.random() * 1.8 }))
    .sort((a, b) => a.key - b.key)
    .map((x) => x.h);
}

/** 퍼즐 하나 시도: 정답 → 약한 힌트부터 유일해질 때까지 추가 → 불필요한 힌트 제거. */
function tryGenerate(digitCount: number): Candidate | null {
  const answer = randomAnswer(digitCount);
  const pool = buildHintPool(answer);
  const order = weakFirst(pool);

  let selected: HintSpec[] = [];
  let unique = false;
  for (const h of order) {
    selected.push(h);
    if (selected.length >= 2 && isUnique(digitCount, selected)) {
      unique = true;
      break;
    }
  }
  if (!unique) return null;

  // 최소화: 강한 힌트부터 빼 보고, 빼도 여전히 유일하면 버린다.
  // 남는 힌트는 하나라도 빠지면 답이 여러 개가 되는 "전부 필요한" 조합이 된다.
  const removalOrder = [...selected].sort((a, b) => hintStrength(b) - hintStrength(a));
  for (const h of removalOrder) {
    const without = selected.filter((x) => x !== h);
    if (without.length > 0 && isUnique(digitCount, without)) selected = without;
  }

  const strongCount = selected.filter((h) => hintStrength(h) === 3).length;
  return {
    answer,
    hints: shuffle(selected),
    pool: pool.filter((h) => !selected.includes(h)),
    // 필요한 힌트가 많을수록, 강한 힌트가 적을수록 어렵다
    difficulty: selected.length - strongCount * 0.5,
  };
}

/**
 * 정답과 "유일한 정답이 보장되는 최소 힌트 조합"을 만든다.
 * 시간 예산 안에서 여러 번 시도해 가장 어려운(많은 힌트를 엮어야 하는) 퍼즐을 고른다.
 * requestedHintCount가 최소 조합보다 크면 남는 칸은 참인 약한 힌트로 채운다.
 */
export function generatePuzzle(
  digitCount: number,
  requestedHintCount: number,
  timeBudgetMs = 1500
): GenerateResult {
  const deadline = Date.now() + timeBudgetMs;
  const target = targetHintCount(digitCount);
  let best: Candidate | null = null;

  for (let attempt = 0; attempt < 40; attempt++) {
    const c = tryGenerate(digitCount);
    if (c && (!best || c.difficulty > best.difficulty)) best = c;
    if (best && best.hints.length >= target) break;
    if (Date.now() > deadline && best) break;
  }
  if (!best) throw new Error("퍼즐 생성에 실패했습니다.");

  const minimumRequired = best.hints.length;
  const hints = [...best.hints];
  // 추가 힌트 요청에는 도움이 되는(강한) 힌트부터 준다
  const remaining = [...best.pool].sort((a, b) => hintStrength(b) - hintStrength(a));

  // 보너스 힌트는 약한 것부터 채워 난이도를 크게 낮추지 않게 한다
  const weakBonus = [...remaining].reverse();
  while (hints.length < requestedHintCount && weakBonus.length > 0) {
    const h = weakBonus.shift()!;
    hints.push(h);
    remaining.splice(remaining.indexOf(h), 1);
  }

  return { answer: best.answer, hints, remainingPool: remaining, minimumRequired };
}

/** 게임 진행 중 "힌트 추가 요청" 시, 남은 풀에서 하나를 꺼내 준다. */
export function drawExtraHint(remainingPool: HintSpec[]): {
  hint: HintSpec | null;
  remainingPool: HintSpec[];
} {
  if (remainingPool.length === 0) return { hint: null, remainingPool };
  const [hint, ...rest] = remainingPool;
  return { hint, remainingPool: rest };
}

/**
 * 워들 방식 피드백. 같은 숫자가 여러 번 나올 수 있으므로 개수를 센다:
 * 먼저 자리까지 맞은 칸(exact)을 빼고, 남은 정답 숫자 개수만큼만 present를 준다.
 */
export function computeFeedback(guess: Digits, answer: Digits): CellFeedback[] {
  const result: CellFeedback[] = guess.map(() => "absent");
  const left = new Map<number, number>();
  guess.forEach((g, i) => {
    if (answer[i] === g) result[i] = "exact";
    else left.set(answer[i], (left.get(answer[i]) ?? 0) + 1);
  });
  guess.forEach((g, i) => {
    if (result[i] === "exact") return;
    const c = left.get(g) ?? 0;
    if (c > 0) {
      result[i] = "present";
      left.set(g, c - 1);
    }
  });
  return result;
}

export function buildReview(
  attempts: { guess: Digits; isCorrect: boolean; createdAt: string }[],
  answer: Digits
): AttemptReview[] {
  return attempts.map((a) => ({
    guess: a.guess,
    isCorrect: a.isCorrect,
    createdAt: a.createdAt,
    feedback: computeFeedback(a.guess, answer),
  }));
}
