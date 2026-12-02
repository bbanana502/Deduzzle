// 조건 질문 힌트: 무작위로 주어진 조건 틀의 빈칸을 플레이어가 채우면, 서버가 정답과 비교해 참/거짓을 알려준다.
// 클라이언트(빈칸 UI)와 서버(판정)가 같이 쓴다. 정답은 서버에서만 넘긴다.

import { euro, placeName } from "./hints";
import type { Digits } from "./types";
import { digitsToNumber } from "./evaluate";

/** 질문 틀. a·b·c는 자리(왼쪽부터 index), n·m은 숫자 */
export type AskQuery =
  | { t: "gtNum"; a: number; n: number } // [자리] 숫자는 [n]보다 크다
  | { t: "gtPos"; a: number; b: number } // [자리] 숫자가 [자리] 숫자보다 크다
  | { t: "sumGe"; a: number; b: number; n: number } // [자리]와 [자리] 숫자의 합은 [n] 이상이다
  | { t: "diffEq"; a: number; b: number; n: number } // [자리]와 [자리] 숫자의 차이는 [n]이다
  | { t: "has"; n: number } // 숫자 [n]이 들어 있다
  | { t: "mod"; a: number; m: number; n: number } // [자리] 숫자를 [m]로 나눈 나머지는 [n]이다
  | { t: "multiple"; m: number } // 이 숫자 전체는 [m]의 배수이다
  | { t: "between"; a: number; b: number; c: number } // [자리] 숫자는 [자리] 숫자보다 크고 [자리] 숫자보다 작다
  | { t: "equal"; a: number; b: number } // [자리]와 [자리]에는 같은 숫자가 들어간다
  | { t: "range"; a: number; n: number; m: number }; // [자리] 숫자는 [n] 이상 [m] 이하이다

export type AskType = AskQuery["t"];
export const ASK_TYPES: AskType[] = ["gtNum", "gtPos", "sumGe", "diffEq", "has", "mod", "multiple", "between", "equal", "range"];

/** 빈칸 하나의 종류와 고를 수 있는 범위 */
export type Slot = { key: "a" | "b" | "c" | "n" | "m"; kind: "pos" | "num"; min: number; max: number };

/** 배수 질문에서 고를 수 있는 수 */
const MULTIPLES = [2, 3, 4, 5, 6, 7, 8, 9, 11];

/** 틀을 "글자 / 빈칸" 조각으로 나눈다 (화면에서 빈칸 자리에 선택 상자를 끼운다) */
export function askTemplate(t: AskType): (string | Slot)[] {
  const pos = (key: "a" | "b" | "c"): Slot => ({ key, kind: "pos", min: 0, max: 0 });
  const num = (min: number, max: number, key: "n" | "m" = "n"): Slot => ({ key, kind: "num", min, max });
  switch (t) {
    case "gtNum":
      return [pos("a"), " 숫자는 ", num(0, 8), "보다 크다"];
    case "gtPos":
      return [pos("a"), " 숫자가 ", pos("b"), " 숫자보다 크다"];
    case "sumGe":
      return [pos("a"), "와 ", pos("b"), " 숫자의 합은 ", num(1, 18), " 이상이다"];
    case "diffEq":
      return [pos("a"), "와 ", pos("b"), " 숫자의 차이는 ", num(0, 9), "이다"];
    case "has":
      return ["숫자 ", num(0, 9), " 이(가) 들어 있다"];
    case "mod":
      return [pos("a"), " 숫자를 ", num(2, 9, "m"), "(으)로 나눈 나머지는 ", num(0, 8), "이다"];
    case "multiple":
      return ["이 숫자 전체는 ", num(2, 11, "m"), "의 배수이다"];
    case "between":
      return [pos("a"), " 숫자는 ", pos("b"), " 숫자보다 크고 ", pos("c"), " 숫자보다 작다"];
    case "equal":
      return [pos("a"), "와 ", pos("b"), "에는 같은 숫자가 들어간다"];
    case "range":
      return [pos("a"), " 숫자는 ", num(0, 9), " 이상 ", num(0, 9, "m"), " 이하이다"];
  }
}

/** 무작위 질문 틀 + 처음 채워 둘 값 (같은 자리 두 번이 되지 않게) */
export function randomAsk(digitCount: number, except?: AskType): AskQuery {
  return normalizeAsk(rawRandomAsk(digitCount, except), digitCount);
}

function rawRandomAsk(digitCount: number, except?: AskType): AskQuery {
  const types = ASK_TYPES.filter((t) => t !== except);
  const t = types[Math.floor(Math.random() * types.length)];
  const r = (lo: number, hi: number) => lo + Math.floor(Math.random() * (hi - lo + 1));
  // 서로 다른 자리 세 개 (자릿수가 3 이상이라 항상 가능)
  const [a, b, c] = Array.from({ length: digitCount }, (_, i) => i).sort(() => Math.random() - 0.5);
  switch (t) {
    case "gtNum":
      return { t, a, n: r(2, 6) };
    case "gtPos":
      return { t, a, b };
    case "sumGe":
      return { t, a, b, n: r(6, 12) };
    case "diffEq":
      return { t, a, b, n: r(1, 4) };
    case "has":
      return { t, n: r(0, 9) };
    case "mod":
      return { t, a, m: r(3, 5), n: 0 };
    case "multiple":
      return { t, m: MULTIPLES[r(0, MULTIPLES.length - 1)] };
    case "between":
      return { t, a, b, c };
    case "equal":
      return { t, a, b };
    case "range": {
      const lo = r(2, 5);
      return { t, a, n: lo, m: lo + r(2, 3) };
    }
  }
}

/**
 * 빈칸에 고를 수 있는 값 목록. 화면의 선택 상자와 서버 검증이 같이 써서,
 * 말이 안 되거나 하나 마나 한 조건은 아예 고를 수 없게 한다.
 * - 두 자리를 고르는 틀: 한쪽에서 고른 자리는 다른 쪽 목록에서 빠진다
 * - 맨 앞자리는 0이 될 수 없으므로 "맨 앞자리 > 0", "맨 앞자리 포함 합 ≥ 1"처럼 항상 참인 값은 뺀다
 */
export function slotOptions(q: AskQuery, slot: Slot, digitCount: number): number[] {
  const range = (lo: number, hi: number) => Array.from({ length: hi - lo + 1 }, (_, i) => lo + i);
  // 자리 빈칸: 다른 자리 빈칸에서 이미 고른 자리는 뺀다
  if (slot.kind === "pos") {
    const rec = q as unknown as Record<string, number>;
    const taken = (["a", "b", "c"] as const).filter((k) => k !== slot.key && k in rec).map((k) => rec[k]);
    return range(0, digitCount - 1).filter((i) => !taken.includes(i));
  }
  switch (q.t) {
    case "gtNum":
      return range(q.a === 0 ? 1 : 0, 8);
    case "sumGe":
      return range(q.a === 0 || q.b === 0 ? 2 : 1, 18);
    case "mod":
      // 나머지는 나누는 수보다 작아야 한다
      return slot.key === "m" ? range(2, 9) : range(0, q.m - 1);
    case "multiple":
      return MULTIPLES;
    case "range": {
      // 맨 앞자리는 1~9. 끝값은 시작값 이상, 그리고 "전 범위"(항상 참)는 고를 수 없게
      const min = q.a === 0 ? 1 : 0;
      if (slot.key === "n") return range(min, 9);
      return range(q.n, 9).filter((hi) => !(q.n <= min && hi === 9));
    }
    default:
      return range(slot.min, slot.max);
  }
}

/** 한 빈칸을 바꾼 뒤, 다른 빈칸 값이 목록에서 빠졌으면 가장 가까운 값으로 맞춘다 */
export function normalizeAsk(q: AskQuery, digitCount: number): AskQuery {
  let next = { ...q } as AskQuery;
  for (const slot of askTemplate(q.t)) {
    if (typeof slot === "string") continue;
    const opts = slotOptions(next, slot, digitCount);
    const cur = (next as unknown as Record<string, number>)[slot.key];
    if (!opts.includes(cur)) {
      const nearest = opts.reduce((best, v) => (Math.abs(v - cur) < Math.abs(best - cur) ? v : best), opts[0]);
      next = { ...next, [slot.key]: nearest } as AskQuery;
    }
  }
  return next;
}

const int = (v: unknown, lo: number, hi: number) => Number.isInteger(v) && (v as number) >= lo && (v as number) <= hi;

/** 서버 입력 검증: 올바르면 정리된 질문, 아니면 null */
export function parseAsk(raw: unknown, digitCount: number): AskQuery | null {
  const q = parseShape(raw, digitCount);
  if (!q) return null;
  // 화면에서 고를 수 있는 값만 허용
  const ok = askTemplate(q.t).every(
    (slot) => typeof slot === "string" || slotOptions(q, slot, digitCount).includes((q as unknown as Record<string, number>)[slot.key])
  );
  return ok ? q : null;
}

function parseShape(raw: unknown, digitCount: number): AskQuery | null {
  if (!raw || typeof raw !== "object") return null;
  const q = raw as Record<string, unknown>;
  const P = (v: unknown) => int(v, 0, digitCount - 1);
  switch (q.t) {
    case "gtNum":
      return P(q.a) && int(q.n, 0, 8) ? { t: "gtNum", a: q.a as number, n: q.n as number } : null;
    case "gtPos":
      return P(q.a) && P(q.b) && q.a !== q.b ? { t: "gtPos", a: q.a as number, b: q.b as number } : null;
    case "sumGe":
      return P(q.a) && P(q.b) && q.a !== q.b && int(q.n, 1, 18) ? { t: "sumGe", a: q.a as number, b: q.b as number, n: q.n as number } : null;
    case "diffEq":
      return P(q.a) && P(q.b) && q.a !== q.b && int(q.n, 0, 9) ? { t: "diffEq", a: q.a as number, b: q.b as number, n: q.n as number } : null;
    case "has":
      return int(q.n, 0, 9) ? { t: "has", n: q.n as number } : null;
    case "mod":
      return P(q.a) && int(q.m, 2, 9) && int(q.n, 0, 8) ? { t: "mod", a: q.a as number, m: q.m as number, n: q.n as number } : null;
    case "multiple":
      return int(q.m, 2, 11) ? { t: "multiple", m: q.m as number } : null;
    case "between":
      return P(q.a) && P(q.b) && P(q.c) && new Set([q.a, q.b, q.c]).size === 3
        ? { t: "between", a: q.a as number, b: q.b as number, c: q.c as number }
        : null;
    case "equal":
      return P(q.a) && P(q.b) && q.a !== q.b ? { t: "equal", a: q.a as number, b: q.b as number } : null;
    case "range":
      return P(q.a) && int(q.n, 0, 9) && int(q.m, 0, 9) ? { t: "range", a: q.a as number, n: q.n as number, m: q.m as number } : null;
    default:
      return null;
  }
}

export function evaluateAsk(q: AskQuery, d: Digits): boolean {
  switch (q.t) {
    case "gtNum":
      return d[q.a] > q.n;
    case "gtPos":
      return d[q.a] > d[q.b];
    case "sumGe":
      return d[q.a] + d[q.b] >= q.n;
    case "diffEq":
      return Math.abs(d[q.a] - d[q.b]) === q.n;
    case "has":
      return d.includes(q.n);
    case "mod":
      return d[q.a] % q.m === q.n;
    case "multiple":
      return digitsToNumber(d) % q.m === 0;
    case "between":
      return d[q.b] < d[q.a] && d[q.a] < d[q.c];
    case "equal":
      return d[q.a] === d[q.b];
    case "range":
      return d[q.a] >= q.n && d[q.a] <= q.m;
  }
}

/** 받침 있는 숫자(0,1,3,6,7,8)인지 — 조사 고르기용 */
const batchim = (n: number) => [0, 1, 3, 6, 7, 8].includes(n % 10);

/** 판정 결과를 힌트 문장으로 (참이면 그대로, 거짓이면 부정문) */
export function askResultText(q: AskQuery, truth: boolean, digitCount: number): string {
  const P = (i: number) => placeName(i, digitCount);
  switch (q.t) {
    case "gtNum":
      return truth ? `${P(q.a)} 숫자는 ${q.n}보다 크다.` : `${P(q.a)} 숫자는 ${q.n}보다 크지 않다.`;
    case "gtPos":
      return truth ? `${P(q.a)} 숫자가 ${P(q.b)} 숫자보다 크다.` : `${P(q.a)} 숫자는 ${P(q.b)} 숫자보다 크지 않다.`;
    case "sumGe":
      return truth ? `${P(q.a)}와 ${P(q.b)} 숫자의 합은 ${q.n} 이상이다.` : `${P(q.a)}와 ${P(q.b)} 숫자의 합은 ${q.n}보다 작다.`;
    case "diffEq":
      return truth
        ? `${P(q.a)}와 ${P(q.b)} 숫자의 차이는 ${q.n}이다.`
        : `${P(q.a)}와 ${P(q.b)} 숫자의 차이는 ${q.n}${batchim(q.n) ? "이" : "가"} 아니다.`;
    case "has":
      return truth ? `숫자 ${q.n}${batchim(q.n) ? "이" : "가"} 들어 있다.` : `숫자 ${q.n}${batchim(q.n) ? "은" : "는"} 어느 자리에도 없다.`;
    case "mod":
      return `${P(q.a)} 숫자를 ${q.m}${euro(q.m)} 나눈 나머지는 ${q.n}${truth ? "이다" : `${batchim(q.n) ? "이" : "가"} 아니다`}.`;
    case "multiple":
      return truth ? `이 숫자 전체는 ${q.m}의 배수이다.` : `이 숫자 전체는 ${q.m}의 배수가 아니다.`;
    case "between":
      return truth
        ? `${P(q.a)} 숫자는 ${P(q.b)} 숫자보다 크고 ${P(q.c)} 숫자보다 작다.`
        : `"${P(q.a)} 숫자는 ${P(q.b)} 숫자보다 크고 ${P(q.c)} 숫자보다 작다"는 거짓이다.`;
    case "equal":
      return truth ? `${P(q.a)}와 ${P(q.b)}에는 같은 숫자가 들어간다.` : `${P(q.a)}와 ${P(q.b)}의 숫자는 서로 다르다.`;
    case "range":
      return truth ? `${P(q.a)} 숫자는 ${q.n} 이상 ${q.m} 이하이다.` : `${P(q.a)} 숫자는 ${q.n} 이상 ${q.m} 이하가 아니다.`;
  }
}
