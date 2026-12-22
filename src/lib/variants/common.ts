// 새 퍼즐 종류(연산·색 순서·논리 표·한글 단어)가 함께 쓰는 도구

export type VariantKind = "arith" | "colors" | "logic" | "word";
export type VariantLevel = "easy" | "normal" | "hard";
export const VARIANT_KINDS: VariantKind[] = ["arith", "colors", "logic", "word"];
export const VARIANT_LEVELS: VariantLevel[] = ["easy", "normal", "hard"];

export const rand = (n: number) => Math.floor(Math.random() * n);
export const pick = <T>(arr: readonly T[]): T => arr[rand(arr.length)];
export function shuffle<T>(arr: readonly T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = rand(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
/** 0..n-1 중 k개를 고른 순열 전부 */
export function permutations(n: number, k: number): number[][] {
  const out: number[][] = [];
  const cur: number[] = [];
  const used = new Array(n).fill(false);
  const go = () => {
    if (cur.length === k) return void out.push([...cur]);
    for (let i = 0; i < n; i++) {
      if (used[i]) continue;
      used[i] = true;
      cur.push(i);
      go();
      cur.pop();
      used[i] = false;
    }
  };
  go();
  return out;
}

/**
 * 힌트 고르기: 정답에 맞는 무작위 힌트를 후보를 줄이는 것만 골라 넣다가 후보가 하나 남으면,
 * 하나씩 빼 봐도 여전히 답이 하나로 정해지는 힌트는 뺀다 (군더더기 없는 힌트 묶음).
 */
export function buildHints<C, H>(
  cands: C[],
  answer: C,
  randomHint: () => H | null,
  test: (h: H, c: C) => boolean,
  opts: { tries?: number; maxHints?: number } = {},
): H[] | null {
  const { tries = 4000, maxHints = 24 } = opts;
  let cur = cands;
  const hints: H[] = [];
  for (let t = 0; t < tries && cur.length > 1 && hints.length < maxHints * 2; t++) {
    const h = randomHint();
    if (!h || !test(h, answer)) continue;
    const next = cur.filter((c) => test(h, c));
    if (next.length === cur.length) continue;
    hints.push(h);
    cur = next;
  }
  if (cur.length !== 1) return null;
  const unique = (hs: H[]) => {
    let n = 0;
    for (const c of cands) {
      if (hs.every((h) => test(h, c)) && ++n > 1) return false;
    }
    return n === 1;
  };
  for (let i = hints.length - 1; i >= 0; i--) {
    const rest = hints.filter((_, j) => j !== i);
    if (unique(rest)) hints.splice(i, 1);
  }
  return hints.length <= maxHints ? shuffle(hints) : null;
}

/** 받침에 따라 조사 고르기: josa("사람", "은", "는") → "사람은" */
export function josa(word: string, withBatchim: string, without: string) {
  const last = word.charCodeAt(word.length - 1);
  if (last < 0xac00 || last > 0xd7a3) return word + without;
  const jong = (last - 0xac00) % 28;
  // "으로/로": ㄹ 받침은 "로"
  if (withBatchim === "으로" && jong === 8) return word + without;
  return word + (jong ? withBatchim : without);
}

export type CheckResult = {
  correct: boolean;
  /** 정답에 가까운 정도 0~1 (감점 계산용, 게임 중에는 보여주지 않는다) */
  closeness: number;
  /** 감점 없이 돌려보내는 경우 (예: 입력이 덜 채워짐, 힌트에는 맞는 다른 단어) */
  retry?: string;
};

export interface VariantEngine<P, S, G> {
  /** 공개 문제 (힌트 문장 포함) + 서버만 아는 정답 */
  generate(level: VariantLevel): { puzzle: P; secret: S };
  /** 입력을 검사 가능한 형태로 (형식이 틀리면 null) */
  parseGuess(puzzle: P, raw: unknown): G | null;
  check(puzzle: P, secret: S, guess: G): CheckResult;
  /** 포기/정답 화면에서 보여줄 정답 */
  reveal(puzzle: P, secret: S): unknown;
}
