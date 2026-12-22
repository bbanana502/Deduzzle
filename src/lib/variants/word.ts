import { pick, rand, type VariantEngine, type VariantLevel } from "./common";
import { WORDS } from "./words";

// 한글 단어: 숨은 낱말 하나를 자모 힌트(첫소리·모음·받침)만으로 맞힌다.

const CHO = [..."ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ"];
const JUNG = [..."ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ"];
const JONG = ["", ..."ㄱㄲㄳㄴㄵㄶㄷㄹㄺㄻㄼㄽㄾㄿㅀㅁㅂㅄㅅㅆㅇㅈㅊㅋㅌㅍㅎ"];
type Syl = { cho: string; jung: string; jong: string };

export function split(word: string): Syl[] | null {
  const out: Syl[] = [];
  for (const ch of word) {
    const code = ch.charCodeAt(0) - 0xac00;
    if (code < 0 || code >= 11172) return null;
    out.push({ cho: CHO[Math.floor(code / 588)], jung: JUNG[Math.floor((code % 588) / 28)], jong: JONG[code % 28] });
  }
  return out;
}

const ORD = ["첫", "두", "세", "네"];
const nth = (i: number) => `${ORD[i] ?? `${i + 1}`} 번째 글자`;
/** 자음 이름은 모두 받침으로 끝나고(기역·니은…), 모음 이름은 받침이 없다 */
const jSubj = (j: string) => j + (CHO.includes(j) || JONG.includes(j) ? "이" : "가");

type H =
  | { t: "cho"; i: number; j: string; is: boolean }
  | { t: "jung"; i: number; j: string; is: boolean }
  | { t: "jong"; i: number; j: string }
  | { t: "hasCons"; j: string; is: boolean }
  | { t: "hasVowel"; j: string; is: boolean }
  | { t: "jongCount"; k: number };

function test(h: H, w: Syl[]): boolean {
  switch (h.t) {
    case "cho":
      return (w[h.i]?.cho === h.j) === h.is;
    case "jung":
      return (w[h.i]?.jung === h.j) === h.is;
    case "jong":
      return w[h.i]?.jong === h.j;
    case "hasCons":
      return w.some((s) => s.cho === h.j || s.jong === h.j) === h.is;
    case "hasVowel":
      return w.some((s) => s.jung === h.j) === h.is;
    case "jongCount":
      return w.filter((s) => s.jong).length === h.k;
  }
}
function text(h: H): string {
  switch (h.t) {
    case "cho":
      return h.is ? `${nth(h.i)}의 첫소리는 ${h.j}` : `${nth(h.i)}의 첫소리는 ${jSubj(h.j)} 아니다`;
    case "jung":
      return h.is ? `${nth(h.i)}의 모음은 ${h.j}` : `${nth(h.i)}의 모음은 ${jSubj(h.j)} 아니다`;
    case "jong":
      return h.j ? `${nth(h.i)}의 받침은 ${h.j}` : `${nth(h.i)}에는 받침이 없다`;
    case "hasCons":
      return h.is ? `자음 ${jSubj(h.j)} 들어 있다 (첫소리·받침 어디든)` : `자음 ${h.j}은 어디에도 없다`;
    case "hasVowel":
      return h.is ? `모음 ${jSubj(h.j)} 들어 있다` : `모음 ${h.j}는 어디에도 없다`;
    case "jongCount":
      return h.k === 0 ? "받침이 있는 글자가 하나도 없다" : `받침이 있는 글자는 ${h.k}개`;
  }
}

export const WORD_LEVEL: Record<VariantLevel, { len: number; topic: boolean }> = {
  easy: { len: 2, topic: true },
  normal: { len: 2, topic: false },
  hard: { len: 3, topic: false },
};

export type WordPuzzle = { length: number; topic: string | null; hints: string[] };
export type WordSecret = { word: string; specs: H[] };

/** 실제로 쓰일 법한 받침만 (복잡한 겹받침 일부 제외) */
const JONG_OK = ["", ..."ㄱㄲㄴㄵㄶㄷㄹㄺㄻㄼㅁㅂㅄㅅㅆㅇㅈㅊㅋㅌㅍㅎ"];
const UNIVERSE: Syl[] = CHO.flatMap((cho) => JUNG.flatMap((jung) => JONG_OK.map((jong) => ({ cho, jung, jong }))));
const positional = (h: H) => h.t === "cho" || h.t === "jung" || h.t === "jong";
/** 힌트를 모두 만족하는 글자 조합 수 (사전과 상관없이 가능한 모든 한글). 너무 많으면 대략값 */
function universeCount(hints: H[], n: number, cap: number): number {
  const sets = Array.from({ length: n }, (_, i) => UNIVERSE.filter((s) => hints.every((h) => !positional(h) || (h as { i: number }).i !== i || test({ ...h, i: 0 } as H, [s]))));
  const product = sets.reduce((p, st) => p * st.length, 1);
  if (product > 60_000) return product;
  const globals = hints.filter((h) => !positional(h));
  let count = 0;
  const cur: Syl[] = [];
  const go = (i: number): boolean => {
    if (i === n) {
      if (globals.every((h) => test(h, cur)) && ++count > cap) return false;
      return true;
    }
    for (const s of sets[i]) {
      cur[i] = s;
      if (!go(i + 1)) return false;
    }
    return true;
  };
  go(0);
  return count;
}

/** 후보가 이 수 이하로 좁혀지고, 사전 안에서는 정답 하나만 남을 때까지 힌트를 준다 */
const MAX_LEFT: Record<VariantLevel, number> = { easy: 300, normal: 80, hard: 200 };

function make(word: string, pool: string[], level: VariantLevel): H[] | null {
  const target = split(word)!;
  const n = target.length;
  const dict = [...new Set(pool)].map((w) => split(w)).filter((x): x is Syl[] => !!x && x.length === n && x.map((y, i) => y.cho + y.jung + y.jong !== target[i].cho + target[i].jung + target[i].jong).some(Boolean));
  const vowels = [...new Set(UNIVERSE.map((x) => x.jung))];
  const consonants = CHO;
  const randomHint = (): H => {
    const r = rand(100);
    const i = rand(n);
    const s = target[i];
    if (r < 16) return { t: "cho", i, j: s.cho, is: true };
    if (r < 26) {
      const j = pick(CHO);
      return { t: "cho", i, j, is: s.cho === j };
    }
    if (r < 40) return { t: "jung", i, j: s.jung, is: true };
    if (r < 48) {
      const j = pick(vowels);
      return { t: "jung", i, j, is: s.jung === j };
    }
    if (r < 62) return { t: "jong", i, j: s.jong };
    if (r < 76) {
      const j = pick(consonants);
      return { t: "hasCons", j, is: target.some((x) => x.cho === j || x.jong === j) };
    }
    if (r < 90) {
      const j = pick(vowels);
      return { t: "hasVowel", j, is: target.some((x) => x.jung === j) };
    }
    return { t: "jongCount", k: target.filter((x) => x.jong).length };
  };
  const cap = MAX_LEFT[level];
  const ok = (hs: H[]) => dict.every((d) => !hs.every((h) => test(h, d))) && universeCount(hs, n, cap) <= cap;
  const hints: H[] = [];
  let measure = Infinity;
  for (let t = 0; t < 400 && !ok(hints); t++) {
    const h = randomHint();
    if (hints.some((x) => JSON.stringify(x) === JSON.stringify(h))) continue;
    const next = [...hints, h];
    const m = universeCount(next, n, 1_000_000) + dict.filter((d) => next.every((x) => test(x, d))).length * 1000;
    if (m >= measure) continue;
    hints.push(h);
    measure = m;
  }
  if (!ok(hints)) return null;
  for (let i = hints.length - 1; i >= 0; i--) {
    const rest = hints.filter((_, j) => j !== i);
    if (ok(rest)) hints.splice(i, 1);
  }
  return hints.length <= n * 4 + 2 ? hints.sort(() => Math.random() - 0.5) : null;
}

export const wordEngine: VariantEngine<WordPuzzle, WordSecret, string> & {
  fromAnswer(word: string): { puzzle: WordPuzzle; secret: WordSecret };
} = {
  generate(level) {
    const { len, topic } = WORD_LEVEL[level];
    for (let attempt = 0; attempt < 40; attempt++) {
      const t = pick(Object.keys(WORDS));
      const options = WORDS[t].filter((w) => w.length === len);
      if (!options.length) continue;
      const word = pick(options);
      const pool = topic ? WORDS[t] : Object.values(WORDS).flat();
      const hints = make(word, pool, level);
      if (hints) return { puzzle: { length: len, topic: topic ? t : null, hints: hints.map(text) }, secret: { word, specs: hints } };
    }
    throw new Error("단어 문제를 만들지 못했어요.");
  },
  fromAnswer(word) {
    const w = word.replace(/\s+/g, "");
    const s = split(w);
    if (!s || s.length < 2 || s.length > 4) throw new Error("한글 2~4글자 낱말로 정해 주세요.");
    for (let attempt = 0; attempt < 30; attempt++) {
      const hints = make(w, Object.values(WORDS).flat(), s.length === 2 ? "normal" : "hard");
      if (hints) return { puzzle: { length: s.length, topic: null, hints: hints.map(text) }, secret: { word: w, specs: hints } };
    }
    throw new Error("이 낱말로는 문제를 만들지 못했어요.");
  },
  parseGuess(_p, raw) {
    return typeof raw === "string" ? raw.replace(/\s+/g, "").slice(0, 10) : null;
  },
  check(p, s, g) {
    const gs = split(g);
    if (!gs || gs.length !== p.length) return { correct: false, closeness: 0, retry: `한글 ${p.length}글자로 적어 주세요.` };
    if (g === s.word) return { correct: true, closeness: 1 };
    // 힌트에는 모두 맞는 다른 낱말이면 감점 없이 돌려보낸다 (사전에 없는 낱말일 수 있으니)
    if (s.specs.every((h) => test(h, gs))) return { correct: false, closeness: 0, retry: "힌트에는 모두 맞지만 정답 낱말이 아니에요. 더 흔한 낱말을 떠올려 보세요." };
    const ws = split(s.word)!;
    let hit = 0;
    ws.forEach((x, i) => {
      if (gs[i].cho === x.cho) hit++;
      if (gs[i].jung === x.jung) hit++;
      if (gs[i].jong === x.jong) hit++;
    });
    return { correct: false, closeness: hit / (ws.length * 3) };
  },
  reveal: (_p, s) => s.word,
};
