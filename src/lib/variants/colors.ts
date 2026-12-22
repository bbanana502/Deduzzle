import { buildHints, josa, permutations, pick, rand, shuffle, type VariantEngine, type VariantLevel } from "./common";

// 색 순서: 서로 다른 색 구슬 몇 개가 한 줄로 놓여 있다. 힌트만 보고 순서를 맞힌다.

export const COLORS = [
  { name: "빨강", hex: "#e5484d" },
  { name: "주황", hex: "#f76b15" },
  { name: "노랑", hex: "#f5c400" },
  { name: "초록", hex: "#30a46c" },
  { name: "파랑", hex: "#0090ff" },
  { name: "보라", hex: "#8e4ec6" },
  { name: "분홍", hex: "#e93d82" },
  { name: "갈색", hex: "#a07553" },
] as const;

const SIZE: Record<VariantLevel, { slots: number; colors: number }> = {
  easy: { slots: 4, colors: 5 },
  normal: { slots: 5, colors: 6 },
  hard: { slots: 6, colors: 8 },
};

type H =
  | { t: "at"; c: number; pos: number; is: boolean }
  | { t: "before"; a: number; b: number }
  | { t: "next"; a: number; b: number; is: boolean }
  | { t: "gap"; a: number; b: number; n: number }
  | { t: "absent"; c: number }
  | { t: "end"; c: number; is: boolean }
  | { t: "rightOf"; a: number; b: number };

const where = (arr: number[], c: number) => arr.indexOf(c);
function test(h: H, arr: number[]): boolean {
  switch (h.t) {
    case "at":
      return (arr[h.pos] === h.c) === h.is;
    case "before": {
      const a = where(arr, h.a), b = where(arr, h.b);
      return a >= 0 && b >= 0 && a < b;
    }
    case "rightOf": {
      const a = where(arr, h.a), b = where(arr, h.b);
      return a >= 0 && b >= 0 && a === b + 1;
    }
    case "next": {
      const a = where(arr, h.a), b = where(arr, h.b);
      return (a >= 0 && b >= 0 && Math.abs(a - b) === 1) === h.is;
    }
    case "gap": {
      const a = where(arr, h.a), b = where(arr, h.b);
      return a >= 0 && b >= 0 && Math.abs(a - b) - 1 === h.n;
    }
    case "absent":
      return where(arr, h.c) < 0;
    case "end": {
      const p = where(arr, h.c);
      return (p === 0 || p === arr.length - 1) === h.is;
    }
  }
}

const N = (i: number) => COLORS[i].name;
function text(h: H): string {
  switch (h.t) {
    case "at":
      return `${h.pos + 1}번째 구슬은 ${N(h.c)}${h.is ? "이다" : "이 아니다"}`;
    case "before":
      return `${josa(N(h.a), "은", "는")} ${N(h.b)}보다 왼쪽에 있다`;
    case "rightOf":
      return `${josa(N(h.a), "은", "는")} ${N(h.b)} 바로 오른쪽에 있다`;
    case "next":
      return `${josa(N(h.a), "과", "와")} ${josa(N(h.b), "은", "는")} ${h.is ? "붙어 있다" : "붙어 있지 않다"}`;
    case "gap":
      return h.n === 0 ? `${josa(N(h.a), "과", "와")} ${josa(N(h.b), "은", "는")} 붙어 있다` : `${josa(N(h.a), "과", "와")} ${N(h.b)} 사이에는 구슬이 ${h.n}개 있다`;
    case "absent":
      return `${josa(N(h.c), "은", "는")} 없다`;
    case "end":
      return `${josa(N(h.c), "은", "는")} ${h.is ? "맨 끝(왼쪽 끝이나 오른쪽 끝)에 있다" : "양 끝에 있지 않다"}`;
  }
}

export type ColorsPuzzle = { slots: number; palette: { name: string; hex: string }[]; hints: string[] };
export type ColorsSecret = { order: number[] };

export const COLORS_SIZE = SIZE;

export const colorsEngine: VariantEngine<ColorsPuzzle, ColorsSecret, number[]> & {
  fromAnswer(level: VariantLevel, order: number[]): { puzzle: ColorsPuzzle; secret: ColorsSecret };
} = {
  generate(level) {
    return this.fromAnswer(level, []);
  },
  fromAnswer(level, fixed) {
    const { slots, colors } = SIZE[level];
    const all = permutations(colors, slots);
    const directMax = level === "easy" ? 2 : level === "normal" ? 1 : 0;
    for (let attempt = 0; attempt < 30; attempt++) {
      const order = fixed.length ? fixed : shuffle([...Array(colors).keys()]).slice(0, slots);
      const present = order;
      const absent = [...Array(colors).keys()].filter((c) => !order.includes(c));
      let direct = 0;
      const randomHint = (): H | null => {
        const r = rand(100);
        const a = pick(present);
        const b = pick(present.filter((x) => x !== a));
        if (r < 8) {
          if (direct >= directMax) return null;
          direct++;
          return { t: "at", c: a, pos: where(order, a), is: true };
        }
        if (r < 18) {
          const c = pick([...Array(colors).keys()]);
          const pos = rand(slots);
          return { t: "at", c, pos, is: order[pos] === c };
        }
        if (r < 40) return where(order, a) < where(order, b) ? { t: "before", a, b } : { t: "before", a: b, b: a };
        if (r < 50) return where(order, a) === where(order, b) + 1 ? { t: "rightOf", a, b } : null;
        if (r < 66) return { t: "next", a, b, is: Math.abs(where(order, a) - where(order, b)) === 1 };
        if (r < 78) return { t: "gap", a, b, n: Math.abs(where(order, a) - where(order, b)) - 1 };
        if (r < 88) return absent.length ? { t: "absent", c: pick(absent) } : null;
        return { t: "end", c: a, is: where(order, a) === 0 || where(order, a) === slots - 1 };
      };
      const hints = buildHints(all, order, randomHint, test, { maxHints: level === "hard" ? 12 : 9 });
      if (hints) {
        return {
          puzzle: { slots, palette: COLORS.slice(0, colors).map((c) => ({ ...c })), hints: hints.map(text) },
          secret: { order },
        };
      }
    }
    throw new Error("색 순서 문제를 만들지 못했어요.");
  },
  parseGuess(p, raw) {
    if (!Array.isArray(raw) || raw.length !== p.slots) return null;
    const g = raw.map(Number);
    if (g.some((x) => !Number.isInteger(x) || x < 0 || x >= p.palette.length)) return null;
    return g;
  },
  check(_p, s, g) {
    if (new Set(g).size !== g.length) return { correct: false, closeness: 0, retry: "같은 색은 한 번만 쓸 수 있어요." };
    const hit = g.filter((c, i) => c === s.order[i]).length;
    return { correct: hit === s.order.length, closeness: hit / s.order.length };
  },
  reveal: (_p, s) => s.order,
};
