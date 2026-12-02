import type { HintSpec } from "./types";
import { evaluateHint } from "./evaluate";

/**
 * 사람이 푸는 방식을 흉내 낸 추론기.
 *
 * 자리마다 "아직 가능한 숫자" 후보(비트마스크)를 두고,
 *  1) 힌트 하나씩 보면서, 그 힌트만으로는 절대 불가능한 후보를 지운다 (연필 메모 지우기).
 *  2) 더 지울 게 없으면 "이 칸이 v라고 가정하면 모순이 나는가?"를 한 단계만 시도한다 (가정 → 모순 → 제거).
 * 지우기만으로 모든 칸이 하나로 좁혀지면, 그 퍼즐은 찍지 않고 추론만으로 풀린다.
 * 지우기는 항상 "어떤 해에도 없는 값"만 지우므로, 끝까지 풀렸다면 해는 정확히 하나다.
 */

type Domains = number[]; // domains[pos] = 0~9 후보 비트마스크

const ALL = 0b1111111111;
const bit = (v: number) => 1 << v;
const has = (mask: number, v: number) => (mask & bit(v)) !== 0;
const size = (mask: number) => {
  let c = 0;
  for (let m = mask; m; m &= m - 1) c++;
  return c;
};
const values = (mask: number) => {
  const out: number[] = [];
  for (let v = 0; v <= 9; v++) if (has(mask, v)) out.push(v);
  return out;
};

/** 힌트가 실제로 읽는 자리들 (나머지 자리는 그 힌트 판정에 영향 없음) */
function positionsOf(h: HintSpec, n: number): number[] {
  switch (h.kind) {
    case "range":
    case "parity":
    case "posMod":
      return [h.pos];
    case "compare":
      return [h.bigger, h.smaller];
    case "equal":
    case "diff":
    case "product":
      return [h.posA, h.posB];
    case "between":
      return [h.pos, h.low, h.high];
    case "sum":
      return h.positions;
    default:
      return Array.from({ length: n }, (_, i) => i);
  }
}

/** 이 힌트를 볼 때 후보 조합을 다 따져볼 수 있는 최대 경우의 수 (사람이 감당 가능한 수준 대용) */
const ENUM_LIMIT = 200;

/**
 * 힌트 하나 기준으로 후보를 지운다 (일반화 아크 일관성).
 * 관련 자리의 후보 조합을 전부 대입해 보고, 한 번도 성립에 쓰이지 않은 값을 제거한다.
 * 조합이 너무 많으면(아직 후보가 덜 좁혀졌으면) 이 힌트는 나중으로 미룬다.
 * 반환: 바뀐 게 있으면 true, 모순(후보 0개)이면 null
 */
function reviseHint(h: HintSpec, d: Domains, n: number): boolean | null {
  const pos = positionsOf(h, n);
  let combos = 1;
  for (const p of pos) {
    combos *= size(d[p]);
    if (combos > ENUM_LIMIT) return false;
  }
  const lists = pos.map((p) => values(d[p]));
  const supported = pos.map(() => 0);
  const digits = new Array(n).fill(0);
  let any = false;

  const walk = (k: number) => {
    if (k === pos.length) {
      if (evaluateHint(h, digits)) {
        any = true;
        for (let i = 0; i < pos.length; i++) supported[i] |= bit(digits[pos[i]]);
      }
      return;
    }
    for (const v of lists[k]) {
      digits[pos[k]] = v;
      walk(k + 1);
    }
  };
  walk(0);

  if (!any) return null;
  let changed = false;
  for (let i = 0; i < pos.length; i++) {
    const next = d[pos[i]] & supported[i];
    if (next !== d[pos[i]]) {
      d[pos[i]] = next;
      changed = true;
    }
  }
  return changed;
}

/** 더 지울 게 없을 때까지 힌트를 반복 적용. 반환: 걸린 "라운드" 수, 모순이면 -1 */
function propagate(hints: HintSpec[], d: Domains, n: number): number {
  let rounds = 0;
  for (;;) {
    let changed = false;
    for (const h of hints) {
      const r = reviseHint(h, d, n);
      if (r === null) return -1;
      if (r) changed = true;
    }
    if (!changed) return rounds;
    rounds++;
  }
}

export interface DeduceResult {
  /** 추론만으로 모든 자리가 확정됐는지 */
  solved: boolean;
  /** 확정된 답 (solved일 때) */
  answer: number[] | null;
  /** 지우기 라운드 총합 (클수록 여러 단계를 거쳐야 함) */
  rounds: number;
  /** "가정 → 모순"으로 후보를 지운 횟수 (클수록 고급 추론 필요) */
  contradictions: number;
}

export function deduce(digitCount: number, hints: HintSpec[], allowAssumption = true): DeduceResult {
  const n = digitCount;
  const d: Domains = Array.from({ length: n }, (_, i) => (i === 0 ? ALL & ~1 : ALL));
  let rounds = propagate(hints, d, n);
  let contradictions = 0;
  if (rounds < 0) return { solved: false, answer: null, rounds: 0, contradictions: 0 };

  const isSolved = () => d.every((m) => size(m) === 1);

  while (!isSolved() && allowAssumption) {
    let removed = false;
    for (let p = 0; p < n && !removed; p++) {
      if (size(d[p]) < 2) continue;
      for (const v of values(d[p])) {
        const trial = [...d];
        trial[p] = bit(v);
        if (propagate(hints, trial, n) < 0) {
          d[p] &= ~bit(v);
          contradictions++;
          removed = true;
          break;
        }
      }
    }
    if (!removed) break;
    const r = propagate(hints, d, n);
    if (r < 0) return { solved: false, answer: null, rounds, contradictions };
    rounds += r + 1;
  }

  const solved = isSolved();
  return {
    solved,
    answer: solved ? d.map((m) => values(m)[0]) : null,
    rounds,
    contradictions,
  };
}

/** 후보 공간 크기(로그) — 힌트가 얼마나 좁혀 주는지 비교할 때 쓴다 */
export function remainingLog2(digitCount: number, hints: HintSpec[]): number {
  const n = digitCount;
  const d: Domains = Array.from({ length: n }, (_, i) => (i === 0 ? ALL & ~1 : ALL));
  if (propagate(hints, d, n) < 0) return -1;
  return d.reduce((acc, m) => acc + Math.log2(size(m)), 0);
}
