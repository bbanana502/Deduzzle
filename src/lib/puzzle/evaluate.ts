import type { Digits, HintSpec } from "./types";

export function digitsToNumber(digits: Digits): number {
  return digits.reduce((acc, d) => acc * 10 + d, 0);
}

function countWhere(digits: Digits, pred: (d: number) => boolean): number {
  let c = 0;
  for (const d of digits) if (pred(d)) c++;
  return c;
}

/** 후보 숫자 배열(모든 자리 확정)이 주어진 힌트 spec을 만족하는지 판정한다. */
export function evaluateHint(spec: HintSpec, digits: Digits): boolean {
  switch (spec.kind) {
    case "range":
      return digits[spec.pos] >= spec.lo && digits[spec.pos] <= spec.hi;
    case "parity":
      return digits[spec.pos] % 2 === (spec.parity === "even" ? 0 : 1);
    case "posMod":
      return digits[spec.pos] % spec.m === spec.r;
    case "compare":
      return digits[spec.bigger] > digits[spec.smaller];
    case "equal":
      return (digits[spec.posA] === digits[spec.posB]) === spec.equal;
    case "diff":
      return Math.abs(digits[spec.posA] - digits[spec.posB]) === spec.diff;
    case "product":
      return digits[spec.posA] * digits[spec.posB] === spec.total;
    case "between":
      return digits[spec.low] < digits[spec.pos] && digits[spec.pos] < digits[spec.high];
    case "digitPlaces": {
      let seen = false;
      for (let i = 0; i < digits.length; i++) {
        if (digits[i] !== spec.digit) continue;
        if (!spec.positions.includes(i)) return false;
        seen = true;
      }
      return seen;
    }
    case "sum":
      return spec.positions.reduce((a, i) => a + digits[i], 0) === spec.total;
    case "multiple":
      return digitsToNumber(digits) % spec.m === 0;
    case "mod":
      return digitsToNumber(digits) % spec.m === spec.r;
    case "contains":
      return digits.includes(spec.digit) === spec.included;
    case "digitCount":
      return countWhere(digits, (d) => d === spec.digit) === spec.count;
    case "duplicate":
      return (new Set(digits).size < digits.length) === spec.has;
    case "distinctCount":
      return new Set(digits).size === spec.count;
    case "evenCount":
      return countWhere(digits, (d) => d % 2 === 0) === spec.count;
    case "greaterCount":
      return countWhere(digits, (d) => d > spec.threshold) === spec.count;
    case "increasingPairs": {
      let c = 0;
      for (let i = 1; i < digits.length; i++) if (digits[i] > digits[i - 1]) c++;
      return c === spec.count;
    }
    case "positionParity": {
      const idx = digits.indexOf(spec.digit);
      if (idx === -1) return false;
      return (idx + 1) % 2 === (spec.parity === "odd" ? 1 : 0);
    }
  }
}
