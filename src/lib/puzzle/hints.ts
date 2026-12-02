import type { Digits, HintSpec } from "./types";
import { digitsToNumber } from "./evaluate";

const PLACE_NAMES = ["일", "십", "백", "천", "만", "십만", "백만", "천만"];

/** 왼쪽부터 index인 자리의 한국어 자리명 (예: 5자리 중 index 0 -> "만의 자리") */
export function placeName(index: number, digitCount: number): string {
  return `${PLACE_NAMES[digitCount - 1 - index]}의 자리`;
}

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

export function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/** 받침 유무에 따라 조사 선택 (숫자 읽기 기준: 0영 1일 2이 3삼 4사 5오 6육 7칠 8팔 9구) */
function josa(n: number, withBatchim: string, without: string): string {
  const last = Math.abs(n) % 10;
  const hasBatchim = [0, 1, 3, 6, 7, 8].includes(last);
  return hasBatchim ? withBatchim : without;
}
const eunNeun = (n: number) => josa(n, "은", "는");
const iGa = (n: number) => josa(n, "이", "가");
/** "3으로 / 4로": ㄹ받침(1·7·8)과 받침 없음은 "로", 나머지 받침은 "으로" */
export const euro = (n: number) => ([0, 3, 6].includes(Math.abs(n) % 10) ? "으로" : "로");

/**
 * 힌트 하나가 정답을 얼마나 직접적으로 알려주는지 (1 = 약함, 3 = 강함).
 * 생성기는 약한 힌트부터 써서 여러 힌트를 엮어야 풀리도록 만들고,
 * "추가 힌트 요청"에는 강한 힌트를 먼저 준다.
 */
export function hintStrength(h: HintSpec): number {
  switch (h.kind) {
    case "compare":
    case "parity":
    case "evenCount":
    case "greaterCount":
    case "increasingPairs":
    case "duplicate":
    case "distinctCount":
      return 1;
    case "equal":
      return h.equal ? 2 : 1;
    case "contains":
      return h.included ? 3 : 2;
    case "multiple":
    case "mod":
    case "posMod":
    case "diff":
    case "sum":
    case "between":
    case "digitPlaces":
      return 2;
    case "range":
    case "product":
    case "digitCount":
    case "positionParity":
      return 3;
  }
}

/** 플레이어가 좋아하는 직관적인 힌트 종류 (배수·크기 비교·사이·범위·위치). 생성기가 우선 고른다. */
export const FAVORED_KINDS = new Set<HintSpec["kind"]>(["multiple", "compare", "between", "range", "digitPlaces"]);

/**
 * 정답을 기준으로 "참인" 힌트 후보를 최대한 다양하게 만든다.
 * engine.ts가 이 중 일부를 골라 유일한 정답이 되도록 조합한다.
 */
export function buildHintPool(answer: Digits): HintSpec[] {
  const n = answer.length;
  const pool: HintSpec[] = [];
  const P = (i: number) => placeName(i, n);
  const allIdx = Array.from({ length: n }, (_, i) => i);
  const pairs: [number, number][] = [];
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) pairs.push([i, j]);

  // ── 자리 하나 ──
  for (let i = 0; i < n; i++) {
    const v = answer[i];
    // 범위는 최소 4개 숫자를 포함하도록 넓게 (너무 좁으면 답을 거의 알려줌)
    const width = randInt(3, 5);
    let lo = Math.max(0, v - randInt(0, width));
    let hi = Math.min(9, lo + width);
    if (hi < v) {
      hi = v;
      lo = Math.max(0, v - width);
    }
    pool.push({ kind: "range", pos: i, lo, hi, text: `${P(i)} 숫자는 ${lo} 이상 ${hi} 이하이다.` });

    const parity = v % 2 === 0 ? "even" : "odd";
    pool.push({ kind: "parity", pos: i, parity, text: `${P(i)} 숫자는 ${parity === "even" ? "짝수" : "홀수"}이다.` });
  }
  // 나머지: 자리 숫자를 3·4·5로 나눈 나머지 (몇 자리만)
  for (const i of shuffle(allIdx).slice(0, Math.min(3, n))) {
    const m = [3, 4, 5][randInt(0, 2)];
    const r = answer[i] % m;
    pool.push({ kind: "posMod", pos: i, m, r, text: `${P(i)} 숫자를 ${m}${euro(m)} 나눈 나머지는 ${r}이다.` });
  }

  // ── 두 자리 관계 ──
  for (const [i, j] of pairs) {
    const a = answer[i];
    const b = answer[j];
    if (a === b) {
      pool.push({ kind: "equal", posA: i, posB: j, equal: true, text: `${P(i)}와 ${P(j)}에는 같은 숫자가 들어간다.` });
    } else {
      const bigger = a > b ? i : j;
      const smaller = a > b ? j : i;
      pool.push({ kind: "compare", bigger, smaller, text: `${P(bigger)} 숫자가 ${P(smaller)} 숫자보다 크다.` });
    }
  }
  for (const [i, j] of shuffle(pairs.filter(([i, j]) => answer[i] !== answer[j])).slice(0, 3)) {
    pool.push({ kind: "equal", posA: i, posB: j, equal: false, text: `${P(i)}와 ${P(j)}의 숫자는 서로 다르다.` });
  }
  for (const [i, j] of shuffle(pairs).slice(0, 4)) {
    const diff = Math.abs(answer[i] - answer[j]);
    pool.push({ kind: "diff", posA: i, posB: j, diff, text: `${P(i)}와 ${P(j)} 숫자의 차이는 ${diff}이다.` });
  }
  for (const [i, j] of shuffle(pairs.filter(([i, j]) => answer[i] * answer[j] > 0)).slice(0, 3)) {
    const total = answer[i] * answer[j];
    pool.push({ kind: "product", posA: i, posB: j, total, text: `${P(i)}와 ${P(j)} 숫자를 곱하면 ${total}이다.` });
  }

  // ── 사이: 가운데 자리 숫자가 두 자리 숫자 사이 ──
  const triples: [number, number, number][] = [];
  for (let p = 0; p < n; p++)
    for (let lo = 0; lo < n; lo++)
      for (let hi = 0; hi < n; hi++)
        if (p !== lo && p !== hi && lo !== hi && answer[lo] < answer[p] && answer[p] < answer[hi]) triples.push([p, lo, hi]);
  for (const [p, lo, hi] of shuffle(triples).slice(0, 4)) {
    pool.push({
      kind: "between",
      pos: p,
      low: lo,
      high: hi,
      text: `${P(p)} 숫자는 ${P(lo)} 숫자보다 크고 ${P(hi)} 숫자보다 작다.`,
    });
  }

  // ── 여러 자리 합 ──
  const totalSum = answer.reduce((a, b) => a + b, 0);
  pool.push({ kind: "sum", positions: allIdx, total: totalSum, text: `모든 자리 숫자의 합은 ${totalSum}이다.` });
  if (n >= 4) {
    const half = Math.floor(n / 2);
    const front = allIdx.slice(0, half);
    const frontSum = front.reduce((a, i) => a + answer[i], 0);
    pool.push({ kind: "sum", positions: front, total: frontSum, text: `왼쪽 ${half}개 자리 숫자의 합은 ${frontSum}이다.` });
    const back = allIdx.slice(half);
    const backSum = back.reduce((a, i) => a + answer[i], 0);
    pool.push({ kind: "sum", positions: back, total: backSum, text: `오른쪽 ${n - half}개 자리 숫자의 합은 ${backSum}이다.` });
  }
  for (let k = 0; k < 3; k++) {
    const size = n >= 4 ? randInt(2, 3) : 2;
    const positions = shuffle(allIdx).slice(0, size).sort((a, b) => a - b);
    const total = positions.reduce((a, i) => a + answer[i], 0);
    pool.push({ kind: "sum", positions, total, text: `${positions.map(P).join(", ")} 숫자의 합은 ${total}이다.` });
  }

  // ── 전체 숫자 ──
  const value = digitsToNumber(answer);
  for (const m of [2, 3, 4, 5, 6, 9, 11]) {
    if (value % m === 0) pool.push({ kind: "multiple", m, text: `이 숫자 전체는 ${m}의 배수이다.` });
  }
  // 나머지: 숫자 전체를 3·4·7·9로 나눈 나머지 (나누어떨어지지 않을 때만, 2개까지)
  for (const m of shuffle([3, 4, 7, 9]).filter((m) => value % m !== 0).slice(0, 2)) {
    const r = value % m;
    pool.push({ kind: "mod", m, r, text: `이 숫자 전체를 ${m}${euro(m)} 나눈 나머지는 ${r}이다.` });
  }

  const counts = new Map<number, number>();
  for (const d of answer) counts.set(d, (counts.get(d) ?? 0) + 1);
  const present = [...counts.keys()];
  const absent = Array.from({ length: 10 }, (_, d) => d).filter((d) => !counts.has(d));

  for (const d of shuffle(absent).slice(0, 3)) {
    pool.push({ kind: "contains", digit: d, included: false, text: `숫자 ${d}${eunNeun(d)} 어느 자리에도 없다.` });
  }
  for (const d of shuffle(present).slice(0, 2)) {
    pool.push({ kind: "contains", digit: d, included: true, text: `숫자 ${d}${iGa(d)} 적어도 한 번 나온다.` });
  }
  // 위치: 숫자 d는 이 자리들 중에만 있다 (실제 위치 + 미끼 자리 1~2개)
  for (const d of shuffle(present).slice(0, 3)) {
    const real = allIdx.filter((i) => answer[i] === d);
    const decoys = shuffle(allIdx.filter((i) => answer[i] !== d)).slice(0, randInt(1, 2));
    const positions = [...real, ...decoys].sort((a, b) => a - b);
    if (positions.length >= n) continue;
    pool.push({
      kind: "digitPlaces",
      digit: d,
      positions,
      text: `숫자 ${d}${eunNeun(d)} ${positions.map(P).join(", ")} 중에서만 나온다.`,
    });
  }

  for (const [d, c] of counts) {
    if (c >= 2) pool.push({ kind: "digitCount", digit: d, count: c, text: `숫자 ${d}${eunNeun(d)} 정확히 ${c}번 나온다.` });
  }

  const has = counts.size < n;
  pool.push({
    kind: "duplicate",
    has,
    text: has ? "두 번 이상 나오는 숫자가 있다." : "모든 자리의 숫자가 서로 다르다 (중복 없음).",
  });
  pool.push({ kind: "distinctCount", count: counts.size, text: `서로 다른 숫자는 모두 ${counts.size}종류이다.` });

  const evens = answer.filter((d) => d % 2 === 0).length;
  pool.push({ kind: "evenCount", count: evens, text: `짝수인 자리는 ${evens}개이다.` });

  for (const threshold of shuffle([3, 4, 5, 6]).slice(0, 2)) {
    const c = answer.filter((d) => d > threshold).length;
    pool.push({ kind: "greaterCount", threshold, count: c, text: `${threshold}보다 큰 숫자가 들어간 자리는 ${c}개이다.` });
  }

  if (n >= 3) {
    let inc = 0;
    for (let i = 1; i < n; i++) if (answer[i] > answer[i - 1]) inc++;
    pool.push({
      kind: "increasingPairs",
      count: inc,
      text: `왼쪽에서 오른쪽으로 읽을 때, 바로 앞 숫자보다 커지는 곳은 ${inc}군데이다.`,
    });
  }

  return shuffle(pool);
}
