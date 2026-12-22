import { buildHints, permutations, pick, rand, shuffle, type VariantEngine, type VariantLevel } from "./common";

// 기호 연산: 글자(가·나·다…)마다 서로 다른 숫자(0~9)가 하나씩 숨어 있다. 식 힌트로 각 글자의 숫자를 맞힌다.

export const ARITH_LETTERS = ["가", "나", "다", "라", "마"];
export const ARITH_SIZE: Record<VariantLevel, number> = { easy: 3, normal: 4, hard: 5 };

type H =
  | { t: "sum"; ps: number[]; v: number }
  | { t: "diff"; a: number; b: number; v: number }
  | { t: "prod"; a: number; b: number; v: number }
  | { t: "rel"; a: number; b: number; c: number }
  | { t: "gt"; a: number; b: number }
  | { t: "parity"; a: number; even: boolean }
  | { t: "times"; a: number; b: number; k: number }
  | { t: "range"; a: number; over: boolean; v: number }
  | { t: "mod"; a: number; m: number; r: number };

function test(h: H, x: number[]): boolean {
  switch (h.t) {
    case "sum":
      return h.ps.reduce((s, p) => s + x[p], 0) === h.v;
    case "diff":
      return x[h.a] - x[h.b] === h.v;
    case "prod":
      return x[h.a] * x[h.b] === h.v;
    case "rel":
      return x[h.a] + x[h.b] === x[h.c];
    case "gt":
      return x[h.a] > x[h.b];
    case "parity":
      return (x[h.a] % 2 === 0) === h.even;
    case "times":
      return x[h.a] === x[h.b] * h.k;
    case "range":
      return h.over ? x[h.a] > h.v : x[h.a] < h.v;
    case "mod":
      return x[h.a] % h.m === h.r;
  }
}

const L = (i: number) => ARITH_LETTERS[i];
function text(h: H, n: number): string {
  switch (h.t) {
    case "sum":
      return h.ps.length === n && n > 2 ? `모든 글자의 합은 ${h.v}` : `${h.ps.map(L).join(" + ")} = ${h.v}`;
    case "diff":
      return `${L(h.a)} − ${L(h.b)} = ${h.v}`;
    case "prod":
      return `${L(h.a)} × ${L(h.b)} = ${h.v}`;
    case "rel":
      return `${L(h.a)} + ${L(h.b)} = ${L(h.c)}`;
    case "gt":
      return `${L(h.a)} > ${L(h.b)}`;
    case "parity":
      return `${L(h.a)}는 ${h.even ? "짝수" : "홀수"}`;
    case "times":
      return `${L(h.a)}는 ${L(h.b)}의 ${h.k}배`;
    case "range":
      return `${L(h.a)}는 ${h.v}보다 ${h.over ? "크다" : "작다"}`;
    case "mod":
      return h.r === 0 ? `${L(h.a)}는 ${h.m}의 배수 (0 포함)` : `${L(h.a)}를 ${h.m}${h.m === 3 ? "으로" : "로"} 나눈 나머지는 ${h.r}`;
  }
}

export type ArithPuzzle = { letters: string[]; hints: string[] };
export type ArithSecret = { values: number[] };

function make(n: number, values: number[], level: VariantLevel) {
  const all = permutations(10, n);
  const idx = [...Array(n).keys()];
  const two = () => {
    const a = pick(idx);
    return [a, pick(idx.filter((x) => x !== a))];
  };
  const randomHint = (): H | null => {
    const r = rand(100);
    const [a, b] = two();
    if (r < 22) return { t: "sum", ps: [a, b], v: values[a] + values[b] };
    if (r < 34) return values[a] > values[b] ? { t: "diff", a, b, v: values[a] - values[b] } : null;
    if (r < 44) return { t: "prod", a, b, v: values[a] * values[b] };
    if (r < 54) {
      const c = idx.find((x) => x !== a && x !== b && values[x] === values[a] + values[b]);
      return c === undefined ? null : { t: "rel", a, b, c };
    }
    if (r < 64) return values[a] > values[b] ? { t: "gt", a, b } : { t: "gt", a: b, b: a };
    if (r < 70) return { t: "parity", a, even: values[a] % 2 === 0 };
    if (r < 76) {
      if (!values[b]) return null;
      const k = values[a] / values[b];
      return Number.isInteger(k) && k >= 2 ? { t: "times", a, b, k } : null;
    }
    if (r < 84) {
      const v = 2 + rand(6);
      return values[a] === v ? null : { t: "range", a, over: values[a] > v, v };
    }
    if (r < 90) {
      const m = pick([3, 4]);
      return { t: "mod", a, m, r: values[a] % m };
    }
    if (n >= 3) {
      const ps = level === "easy" ? idx : [a, b, pick(idx.filter((x) => x !== a && x !== b))];
      return { t: "sum", ps, v: ps.reduce((s, p) => s + values[p], 0) };
    }
    return null;
  };
  return buildHints(all, values, randomHint, test, { maxHints: n + 4 });
}

export const arithEngine: VariantEngine<ArithPuzzle, ArithSecret, number[]> & {
  fromAnswer(values: number[]): { puzzle: ArithPuzzle; secret: ArithSecret };
} = {
  generate(level) {
    const n = ARITH_SIZE[level];
    for (let attempt = 0; attempt < 40; attempt++) {
      const values = shuffle([...Array(10).keys()]).slice(0, n);
      const hints = make(n, values, level);
      if (hints) return { puzzle: { letters: ARITH_LETTERS.slice(0, n), hints: hints.map((h) => text(h, n)) }, secret: { values } };
    }
    throw new Error("연산 문제를 만들지 못했어요.");
  },
  /** 문제 만들기: 출제자가 정한 숫자로 */
  fromAnswer(values) {
    const n = values.length;
    const level: VariantLevel = n <= 3 ? "easy" : n === 4 ? "normal" : "hard";
    for (let attempt = 0; attempt < 40; attempt++) {
      const hints = make(n, values, level);
      if (hints) return { puzzle: { letters: ARITH_LETTERS.slice(0, n), hints: hints.map((h) => text(h, n)) }, secret: { values } };
    }
    throw new Error("이 숫자로는 문제를 만들지 못했어요.");
  },
  parseGuess(p, raw) {
    if (!Array.isArray(raw) || raw.length !== p.letters.length) return null;
    const g = raw.map(Number);
    return g.some((x) => !Number.isInteger(x) || x < 0 || x > 9) ? null : g;
  },
  check(_p, s, g) {
    if (new Set(g).size !== g.length) return { correct: false, closeness: 0, retry: "글자마다 서로 다른 숫자예요. 같은 숫자를 두 번 쓸 수 없어요." };
    const hit = g.filter((v, i) => v === s.values[i]).length;
    return { correct: hit === s.values.length, closeness: hit / s.values.length };
  },
  reveal: (_p, s) => s.values,
};
