import type { Digits, HintSpec, AttemptReview, CellFeedback } from "./types";
import { randomAnswer } from "./solver";
import { deduce, remainingLog2 } from "./logic";
import { buildHintPool, hintStrength, shuffle, FAVORED_KINDS } from "./hints";

export { MIN_DIGITS, MAX_DIGITS } from "./constants";

export interface GenerateResult {
  answer: Digits;
  /** 게임 시작 시 공개되는 힌트 */
  hints: HintSpec[];
  /** 아직 사용하지 않은 나머지 힌트 (추가 힌트 요청 시 앞에서부터 꺼내 씀) */
  remainingPool: HintSpec[];
  /** 추론으로 정답에 도달하는 데 꼭 필요한 최소 힌트 개수 */
  minimumRequired: number;
}

interface Candidate {
  answer: Digits;
  hints: HintSpec[];
  pool: HintSpec[];
  /** 추론에 필요한 단계 (지우기 라운드 + 가정→모순 횟수 가중) */
  complexity: number;
  /** "이 칸이 x라면?" 가정을 세워 모순으로 지운 횟수 = 경우의 수를 따져야 하는 정도 */
  contradictions: number;
}

/**
 * 힌트 양 = 힌트 개수 + 난이도.
 * - few(적음): 꼭 필요한 최소 힌트만, 그중에서도 경우의 수를 가장 많이 따져야 하는 퍼즐
 * - normal(적당함): 최소 조합 + 중간 세기 힌트 2개 → 무난하게 풀림
 * - many(많음): 최소 조합 + 답을 직접 좁혀 주는 강한 힌트 여러 개 → 쉽게 풀림
 */
export type HintLevel = "few" | "normal" | "many";

/** 힌트 후보 점수: 남는 후보 공간이 작을수록 좋고, 한 칸을 바로 알려주는 강한 힌트는 불리하게 */
function scoreHint(digitCount: number, selected: HintSpec[], h: HintSpec): number {
  const left = remainingLog2(digitCount, [...selected, h]);
  if (left < 0) return Infinity;
  // 배수·크기 비교·사이·범위·위치 힌트는 우대, 한 칸을 바로 알려주는 강한 힌트는 약간 불리하게
  const favored = FAVORED_KINDS.has(h.kind) ? -1.6 : 0;
  const strong = hintStrength(h) === 3 && h.kind !== "range" ? 2 : 0;
  return left + favored + strong + Math.random() * 1.2;
}

/**
 * 퍼즐 하나 시도
 * 1) 정보가 많은 힌트부터 골라 "추론만으로" 풀릴 때까지 추가
 * 2) 빼도 여전히 추론으로 풀리는 힌트는 모두 제거 → 힌트는 적고, 하나하나가 꼭 필요
 */
function tryGenerate(digitCount: number, fixedAnswer?: Digits): Candidate | null {
  const answer = fixedAnswer ?? randomAnswer(digitCount);
  const pool = buildHintPool(answer);
  let unused = shuffle(pool);
  let selected: HintSpec[] = [];

  for (let step = 0; step < 24 && unused.length > 0; step++) {
    const sample = unused.slice(0, 14);
    let best = sample[0];
    let bestScore = Infinity;
    for (const h of sample) {
      const sc = scoreHint(digitCount, selected, h);
      if (sc < bestScore) {
        bestScore = sc;
        best = h;
      }
    }
    selected.push(best);
    unused = shuffle(unused.filter((h) => h !== best));
    if (remainingLog2(digitCount, selected) < 7 && deduce(digitCount, selected).solved) break;
  }
  if (!deduce(digitCount, selected).solved) return null;

  const removalOrder = [...selected].sort(
    (a, b) => hintStrength(b) - hintStrength(a) || Math.random() - 0.5
  );
  for (const h of removalOrder) {
    const without = selected.filter((x) => x !== h);
    if (without.length > 0 && deduce(digitCount, without).solved) selected = without;
  }

  const r = deduce(digitCount, selected);
  if (!r.solved) return null;
  return {
    answer,
    hints: shuffle(selected),
    pool: pool.filter((h) => !selected.includes(h)),
    complexity: r.rounds + 3 * r.contradictions,
    contradictions: r.contradictions,
  };
}

/**
 * 좋은 퍼즐: 우선 "충분히 복잡하게"(추론 단계 ≥ 자릿수) 풀려야 하고,
 * 그다음엔 힌트가 적을수록, 풀이 단계가 많을수록 좋다.
 */
function quality(c: Candidate, digitCount: number, level: HintLevel): number {
  const deepEnough = c.complexity >= digitCount && c.hints.length >= 2 ? 100 : 0;
  const kinds = new Set(c.hints.map((h) => h.kind)).size; // 힌트 종류가 다양할수록
  const favored = c.hints.filter((h) => FAVORED_KINDS.has(h.kind)).length;
  if (level === "few") {
    // 어려움: 가정→모순을 여러 번 거쳐야 하는(경우의 수를 많이 따지는) 퍼즐, 약한 힌트 위주
    const strong = c.hints.filter((h) => hintStrength(h) === 3).length;
    return deepEnough + Math.min(c.complexity, digitCount + 12) * 2 + c.contradictions * 4 - strong * 4 - c.hints.length + kinds;
  }
  return deepEnough - c.hints.length * 2 + Math.min(c.complexity, digitCount + 6) + kinds * 1.5 + favored;
}

/** 최소 조합 위에 얹는 힌트: 적당함은 중간 세기 2개, 많음은 강한 힌트부터 자릿수만큼(최소 4개) */
function bonusHints(level: HintLevel, digitCount: number, pool: HintSpec[]): HintSpec[] {
  if (level === "few") return [];
  if (level === "normal") {
    const mid = shuffle(pool.filter((h) => hintStrength(h) === 2));
    const rest = shuffle(pool.filter((h) => hintStrength(h) !== 2));
    return [...mid, ...rest].slice(0, 2);
  }
  const byStrength = shuffle(pool).sort((a, b) => hintStrength(b) - hintStrength(a));
  return byStrength.slice(0, Math.max(4, digitCount));
}

/**
 * 정답과 "추론만으로 유일한 답에 도달하는 최소 힌트 조합"을 만든다.
 * 시간 예산 안에서 여러 번 시도해, 힌트는 적지만 풀이는 복잡한 퍼즐을 고른다.
 * requestedHintCount가 최소 조합보다 크면 남는 칸은 참인 약한 힌트로 채운다.
 */
export function generatePuzzle(
  digitCount: number,
  requestedHintCount: number,
  timeBudgetMs = 1500,
  level: HintLevel = "few",
  /** 문제 만들기: 출제자가 정한 정답으로 힌트만 만든다 */
  fixedAnswer?: Digits
): GenerateResult {
  // 어려움은 후보를 더 많이 만들어 보고 가장 많이 따져야 하는 퍼즐을 고른다
  const budget = level === "few" ? Math.round(timeBudgetMs * 1.6) : timeBudgetMs;
  const deadline = Date.now() + budget;
  let best: Candidate | null = null;

  for (let attempt = 0; attempt < (level === "few" ? 50 : 30); attempt++) {
    const c = tryGenerate(digitCount, fixedAnswer);
    if (c && (!best || quality(c, digitCount, level) > quality(best, digitCount, level))) best = c;
    if (best && Date.now() > deadline) break;
  }
  if (!best) throw new Error("퍼즐 생성에 실패했습니다.");

  const minimumRequired = best.hints.length;
  const hints = [...best.hints];
  // 추가 힌트 요청에는 도움이 되는(강한) 힌트부터 준다
  const remaining = [...best.pool].sort((a, b) => hintStrength(b) - hintStrength(a));

  for (const h of bonusHints(level, digitCount, remaining)) {
    hints.push(h);
    remaining.splice(remaining.indexOf(h), 1);
  }
  // (호환) 개수를 직접 요청하면 남는 칸은 약한 힌트로 채운다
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
