import type { Digits, HintSpec } from "./types";
import { evaluateHint } from "./evaluate";

export { digitsToNumber } from "./evaluate";

/** 정답 생성: 각 자리 0~9 독립 추첨(같은 숫자 중복 가능), 맨 앞자리만 1~9. */
export function randomAnswer(digitCount: number): Digits {
  return Array.from({ length: digitCount }, (_, i) =>
    i === 0 ? 1 + Math.floor(Math.random() * 9) : Math.floor(Math.random() * 10)
  );
}

/**
 * 앞에서부터 len개 자리만 채워졌을 때, 힌트를 아직 만족할 가능성이 있는지 판정한다.
 * false면 이 접두어로 시작하는 모든 후보를 잘라낼 수 있다 (탐색 가지치기).
 * len === n 이면 evaluateHint와 같은 결과를 낸다.
 */
function feasible(spec: HintSpec, d: Digits, len: number, n: number): boolean {
  const rest = n - len;
  const countPrefix = (pred: (x: number) => boolean) => {
    let c = 0;
    for (let i = 0; i < len; i++) if (pred(d[i])) c++;
    return c;
  };
  const between = (have: number, target: number) => have <= target && have + rest >= target;

  switch (spec.kind) {
    case "range":
    case "parity":
    case "posMod":
      return spec.pos >= len || evaluateHint(spec, d);
    case "compare":
      return Math.max(spec.bigger, spec.smaller) >= len || evaluateHint(spec, d);
    case "equal":
    case "diff":
    case "product":
      return Math.max(spec.posA, spec.posB) >= len || evaluateHint(spec, d);
    case "between":
      return Math.max(spec.pos, spec.low, spec.high) >= len || evaluateHint(spec, d);
    case "digitPlaces": {
      for (let i = 0; i < len; i++) if (d[i] === spec.digit && !spec.positions.includes(i)) return false;
      const seen = d.slice(0, len).includes(spec.digit);
      return seen || spec.positions.some((p) => p >= len);
    }
    case "sum": {
      let s = 0;
      let unknown = 0;
      for (const p of spec.positions) {
        if (p < len) s += d[p];
        else unknown++;
      }
      return s <= spec.total && s + 9 * unknown >= spec.total;
    }
    case "contains": {
      const seen = countPrefix((x) => x === spec.digit) > 0;
      return spec.included ? seen || rest > 0 : !seen;
    }
    case "digitCount":
      return between(countPrefix((x) => x === spec.digit), spec.count);
    case "evenCount":
      return between(countPrefix((x) => x % 2 === 0), spec.count);
    case "greaterCount":
      return between(countPrefix((x) => x > spec.threshold), spec.count);
    case "distinctCount":
      return between(new Set(d.slice(0, len)).size, spec.count);
    case "duplicate": {
      const dup = new Set(d.slice(0, len)).size < len;
      return spec.has ? dup || rest > 0 : !dup;
    }
    case "increasingPairs": {
      let c = 0;
      for (let i = 1; i < len; i++) if (d[i] > d[i - 1]) c++;
      return between(c, spec.count);
    }
    case "multiple":
    case "mod":
    case "positionParity":
      return len < n || evaluateHint(spec, d);
  }
}

export interface SolveResult {
  /** 찾은 해의 개수 (limit에서 멈춤) */
  count: number;
  solutions: Digits[];
  /** 탐색 예산을 다 써서 중간에 멈췄으면 true (이 경우 유일성을 보장할 수 없음) */
  exhausted: boolean;
}

/**
 * 힌트를 모두 만족하는 digitCount자리 숫자를 깊이 우선으로 찾는다.
 * 같은 숫자 중복을 허용하므로 전체 공간은 9×10^(n-1) (8자리 9천만)이라 전부 나열하지 않고,
 * 자리를 하나 채울 때마다 feasible()로 불가능한 가지를 잘라낸다.
 * limit개 해를 찾으면 바로 멈춘다 (유일성 검사는 limit=2로 충분).
 */
export function solve(
  digitCount: number,
  hints: HintSpec[],
  limit = 2,
  maxNodes = 3_000_000
): SolveResult {
  const d: number[] = new Array(digitCount).fill(0);
  const solutions: Digits[] = [];
  let nodes = 0;
  let exhausted = false;

  function dfs(len: number): boolean {
    if (len === digitCount) {
      solutions.push([...d]);
      return solutions.length >= limit;
    }
    for (let v = len === 0 ? 1 : 0; v <= 9; v++) {
      if (++nodes > maxNodes) {
        exhausted = true;
        return true;
      }
      d[len] = v;
      let ok = true;
      for (const h of hints) {
        if (!feasible(h, d, len + 1, digitCount)) {
          ok = false;
          break;
        }
      }
      if (ok && dfs(len + 1)) return true;
    }
    return false;
  }

  dfs(0);
  return { count: solutions.length, solutions, exhausted };
}

/** 힌트 집합의 해가 정확히 하나(그리고 그게 answer)인지. 예산 초과는 유일하지 않은 것으로 본다. */
export function isUnique(digitCount: number, hints: HintSpec[], maxNodes?: number): boolean {
  const r = solve(digitCount, hints, 2, maxNodes);
  return !r.exhausted && r.count === 1;
}
