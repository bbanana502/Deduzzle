import { buildHints, josa, pick, rand, shuffle, type VariantEngine, type VariantLevel } from "./common";

// 논리 표: 상황(골목 집·아파트·교실·회사·동아리…)에 사람 n명이 있고, 각자 특징(음료·신발·나라·나이·성별…)이 하나씩 있다.
// 문장 힌트만 보고 누가 어떤 특징인지 표를 채운다.

type Value = { label: string; noun: string; pred: string; neg: string };
type Category = { key: string; name: string; values: Value[]; /** 같은 값이 여러 명일 수 있음 (성별) */ multi?: boolean };

const obj = (v: string) => josa(v, "을", "를");
const simple = (name: string, key: string, vs: string[], noun: (v: string) => string, pred: (v: string) => string, neg: (v: string) => string): Category => ({
  key,
  name,
  values: vs.map((v) => ({ label: v, noun: noun(v), pred: pred(v), neg: neg(v) })),
});

const CATEGORY_POOL: Category[] = [
  simple("음료", "drink", ["커피", "녹차", "우유", "주스", "콜라"], (v) => `${obj(v)} 마시는 사람`, (v) => `${obj(v)} 마신다`, (v) => `${obj(v)} 마시지 않는다`),
  simple("신발", "shoes", ["운동화", "구두", "샌들", "부츠", "슬리퍼"], (v) => `${obj(v)} 신은 사람`, (v) => `${obj(v)} 신었다`, (v) => `${obj(v)} 신지 않았다`),
  simple("나라", "country", ["한국", "일본", "미국", "프랑스", "브라질"], (v) => `${v} 사람`, (v) => `${v} 사람이다`, (v) => `${v} 사람이 아니다`),
  {
    key: "item",
    name: "특징",
    values: [
      { label: "안경", noun: "안경을 쓴 사람", pred: "안경을 썼다", neg: "안경을 쓰지 않았다" },
      { label: "모자", noun: "모자를 쓴 사람", pred: "모자를 썼다", neg: "모자를 쓰지 않았다" },
      { label: "시계", noun: "시계를 찬 사람", pred: "시계를 찼다", neg: "시계를 차지 않았다" },
      { label: "목도리", noun: "목도리를 두른 사람", pred: "목도리를 둘렀다", neg: "목도리를 두르지 않았다" },
      { label: "귀걸이", noun: "귀걸이를 한 사람", pred: "귀걸이를 했다", neg: "귀걸이를 하지 않았다" },
    ],
  },
  simple("옷", "clothes", ["셔츠", "후드티", "정장", "니트", "원피스"], (v) => `${obj(v)} 입은 사람`, (v) => `${obj(v)} 입었다`, (v) => `${obj(v)} 입지 않았다`),
  simple("좋아하는 색", "color", ["빨간색", "파란색", "초록색", "노란색", "보라색"], (v) => `${obj(v)} 좋아하는 사람`, (v) => `${obj(v)} 좋아한다`, (v) => `${obj(v)} 좋아하지 않는다`),
  simple("반려동물", "pet", ["강아지", "고양이", "햄스터", "앵무새", "거북이"], (v) => `${obj(v)} 키우는 사람`, (v) => `${obj(v)} 키운다`, (v) => `${obj(v)} 키우지 않는다`),
  simple("취미", "hobby", ["독서", "요리", "등산", "게임", "노래"], (v) => `취미가 ${v}인 사람`, (v) => `취미가 ${josa(v, "이다", "다")}`, (v) => `취미가 ${josa(v, "이", "가")} 아니다`),
  simple("직업", "job", ["의사", "교사", "요리사", "작가", "경찰"], (v) => `${v}인 사람`, (v) => josa(v, "이다", "다"), (v) => `${josa(v, "이", "가")} 아니다`),
  simple("좋아하는 음식", "food", ["피자", "김밥", "라면", "초밥", "떡볶이"], (v) => `${obj(v)} 좋아하는 사람`, (v) => `${obj(v)} 좋아한다`, (v) => `${obj(v)} 좋아하지 않는다`),
  simple("교통수단", "ride", ["버스", "지하철", "자전거", "택시", "자동차"], (v) => `${obj(v)} 타는 사람`, (v) => `${obj(v)} 탄다`, (v) => `${obj(v)} 타지 않는다`),
];
const GENDER: Category = {
  key: "gender",
  name: "성별",
  multi: true,
  values: [
    { label: "남자", noun: "남자", pred: "남자다", neg: "여자다" },
    { label: "여자", noun: "여자", pred: "여자다", neg: "남자다" },
  ],
};
function ageCategory(n: number): Category {
  const ages = shuffle([...Array(22).keys()].map((i) => 19 + i)).slice(0, n).sort((a, b) => a - b);
  return { key: "age", name: "나이", values: ages.map((a) => ({ label: `${a}살`, noun: `${a}살인 사람`, pred: `${a}살이다`, neg: `${a}살이 아니다` })) };
}

type Theme = {
  key: string;
  title: string;
  intro: (n: number) => string;
  subject: string;
  labels: string[];
  noun: (i: number) => string;
  pred: (i: number) => string;
  neg: (i: number) => string;
  /** 줄지어 있는 상황이면 위치 관계 힌트 */
  pos?: { nextTo: string; before: string; adjacent: string; end: string };
};
const THEMES: Theme[] = [
  {
    key: "street",
    title: "골목 집",
    intro: (n) => `골목에 집 ${n}채가 왼쪽부터 1번~${n}번으로 나란히 있어요. 집마다 한 사람이 살아요.`,
    subject: "집",
    labels: ["1번 집", "2번 집", "3번 집", "4번 집", "5번 집"],
    noun: (i) => `${i + 1}번 집 사람`,
    pred: (i) => `${i + 1}번 집에 산다`,
    neg: (i) => `${i + 1}번 집에 살지 않는다`,
    pos: { nextTo: "의 바로 왼쪽 집에 산다", before: "보다 왼쪽 집에 산다", adjacent: "바로 옆집에 산다", end: "맨 끝 집에 산다" },
  },
  {
    key: "apartment",
    title: "아파트",
    intro: (n) => `${n}층짜리 아파트에 층마다 한 사람이 살아요. 1층이 맨 아래예요.`,
    subject: "층",
    labels: ["1층", "2층", "3층", "4층", "5층"],
    noun: (i) => `${i + 1}층 사람`,
    pred: (i) => `${i + 1}층에 산다`,
    neg: (i) => `${i + 1}층에 살지 않는다`,
    pos: { nextTo: "의 바로 아래층에 산다", before: "보다 아래층에 산다", adjacent: "바로 위아래 층에 산다", end: "맨 위층이나 맨 아래층에 산다" },
  },
  {
    key: "classroom",
    title: "교실 자리",
    intro: (n) => `교실 맨 앞줄에 자리 ${n}개가 왼쪽부터 1번~${n}번으로 있어요. 학생이 한 명씩 앉아요.`,
    subject: "자리",
    labels: ["1번 자리", "2번 자리", "3번 자리", "4번 자리", "5번 자리"],
    noun: (i) => `${i + 1}번 자리 학생`,
    pred: (i) => `${i + 1}번 자리에 앉는다`,
    neg: (i) => `${i + 1}번 자리에 앉지 않는다`,
    pos: { nextTo: "의 바로 왼쪽 자리에 앉는다", before: "보다 왼쪽 자리에 앉는다", adjacent: "바로 옆자리에 앉는다", end: "맨 끝 자리에 앉는다" },
  },
  {
    key: "company",
    title: "회사 부서",
    intro: (n) => `회사의 부서 ${n}곳에 신입 사원이 한 명씩 들어왔어요.`,
    subject: "부서",
    labels: ["기획팀", "개발팀", "디자인팀", "영업팀", "인사팀"],
    noun: (i) => `${["기획팀", "개발팀", "디자인팀", "영업팀", "인사팀"][i]} 신입`,
    pred: (i) => `${["기획팀", "개발팀", "디자인팀", "영업팀", "인사팀"][i]}이다`,
    neg: (i) => `${["기획팀", "개발팀", "디자인팀", "영업팀", "인사팀"][i]}이 아니다`,
  },
  {
    key: "club",
    title: "동아리",
    intro: (n) => `동아리 ${n}곳에 부장이 한 명씩 있어요.`,
    subject: "동아리",
    labels: ["축구부", "미술부", "밴드부", "독서부", "요리부"],
    noun: (i) => `${["축구부", "미술부", "밴드부", "독서부", "요리부"][i]} 부장`,
    pred: (i) => `${["축구부", "미술부", "밴드부", "독서부", "요리부"][i]} 부장이다`,
    neg: (i) => `${["축구부", "미술부", "밴드부", "독서부", "요리부"][i]} 부장이 아니다`,
  },
];

export const LOGIC_SIZE: Record<VariantLevel, { n: number; m: number }> = {
  easy: { n: 3, m: 2 },
  normal: { n: 4, m: 3 },
  hard: { n: 4, m: 4 },
};

/** 값 배열의 모든 배치 (같은 값이 있으면 중복 없이) */
function arrangements(vals: number[]): number[][] {
  const out: number[][] = [];
  const counts = new Map<number, number>();
  vals.forEach((v) => counts.set(v, (counts.get(v) ?? 0) + 1));
  const keys = [...counts.keys()];
  const cur: number[] = [];
  const go = () => {
    if (cur.length === vals.length) return void out.push([...cur]);
    for (const k of keys) {
      if (!counts.get(k)) continue;
      counts.set(k, counts.get(k)! - 1);
      cur.push(k);
      go();
      cur.pop();
      counts.set(k, counts.get(k)! + 1);
    }
  };
  go();
  return out;
}

/** 참조: 주제(-1, 값 = 자리) 또는 특징 c의 값 v */
type Ref = { c: number; v: number };
type H =
  | { t: "same"; a: Ref; b: Ref; is: boolean }
  | { t: "nextTo"; a: Ref; b: Ref }
  | { t: "before"; a: Ref; b: Ref }
  | { t: "adjacent"; a: Ref; b: Ref; is: boolean }
  | { t: "end"; a: Ref; is: boolean }
  | { t: "older"; a: Ref; b: Ref };

export type LogicPuzzle = {
  theme: { key: string; title: string; intro: string; subject: string; labels: string[] };
  categories: { key: string; name: string; values: string[]; counts?: number[] }[];
  hints: string[];
};
/** grid[c][s] = 특징 c에서 주제 s의 값 번호 */
export type LogicSecret = { grid: number[][]; ageCat: number | null };

function setup(level: VariantLevel, themeKey?: string, catKeys?: string[]) {
  const { n, m } = LOGIC_SIZE[level];
  const theme = THEMES.find((t) => t.key === themeKey) ?? pick(THEMES);
  let cats: Category[];
  if (catKeys?.length) {
    cats = catKeys.map((k) => (k === "gender" ? GENDER : k === "age" ? ageCategory(n) : CATEGORY_POOL.find((c) => c.key === k)!)).filter(Boolean);
  } else {
    const pool: Category[] = [...shuffle(CATEGORY_POOL).slice(0, m + 1), ageCategory(n), GENDER];
    cats = shuffle(pool).slice(0, m);
    // 성별만으로는 사람을 가리킬 수 없으니 고유한 특징이 하나는 있어야
    if (cats.every((c) => c.multi)) cats[0] = pick(CATEGORY_POOL);
  }
  const sized = cats.map((c) => (c.multi ? c : { ...c, values: shuffle(c.values).slice(0, n) }));
  return { n, theme, cats: sized };
}

function genderCounts(n: number) {
  const men = n === 3 ? 1 + rand(2) : n === 4 ? pick([1, 2, 2, 3]) : pick([2, 3]);
  return [men, n - men];
}

function build(level: VariantLevel, grid: number[][], theme: Theme, cats: Category[], n: number): H[] | null {
  const m = cats.length;
  const perms = cats.map((c, ci) => (c.multi ? arrangements(grid[ci]) : arrangements([...Array(n).keys()])));
  const radix = perms.map((p) => p.length);
  const total = radix.reduce((a, b) => a * b, 1);
  const enc = (g: number[][]) => {
    let idx = 0;
    for (let c = m - 1; c >= 0; c--) idx = idx * radix[c] + perms[c].findIndex((p) => p.every((v, i) => v === g[c][i]));
    return idx;
  };
  const answer = enc(grid);
  // 같은 배열을 다시 써서 메모리를 아낀다 (test는 한 번에 하나씩만 불린다)
  const scratch: number[][] = new Array(m);
  const get = (idx: number) => {
    for (let c = 0; c < m; c++) {
      scratch[c] = perms[c][idx % radix[c]];
      idx = Math.floor(idx / radix[c]);
    }
    return scratch;
  };
  const who = (g: number[][], r: Ref) => (r.c < 0 ? r.v : g[r.c].indexOf(r.v));
  const ageC = cats.findIndex((c) => c.key === "age");
  const test = (h: H, idx: number): boolean => {
    const g = get(idx);
    switch (h.t) {
      case "same": {
        const sa = who(g, h.a);
        const ok = h.b.c < 0 ? sa === h.b.v : g[h.b.c][sa] === h.b.v;
        return ok === h.is;
      }
      case "nextTo":
        return who(g, h.a) === who(g, h.b) - 1;
      case "before":
        return who(g, h.a) < who(g, h.b);
      case "adjacent":
        return (Math.abs(who(g, h.a) - who(g, h.b)) === 1) === h.is;
      case "end": {
        const s = who(g, h.a);
        return (s === 0 || s === n - 1) === h.is;
      }
      case "older":
        return g[ageC][who(g, h.a)] > g[ageC][who(g, h.b)];
    }
  };
  const unique = cats.map((c, i) => (c.multi ? -1 : i)).filter((i) => i >= 0);
  const refOf = (s: number, c: number): Ref => ({ c, v: c < 0 ? s : grid[c][s] });
  const randomRef = (s: number): Ref => {
    const opts = [...unique, ...(level === "easy" ? [-1] : [])];
    return refOf(s, pick(opts));
  };
  const answerG = grid;
  const randomHint = (): H | null => {
    const s1 = rand(n);
    let s2 = rand(n);
    if (s2 === s1) s2 = (s1 + 1) % n;
    const r = rand(100);
    const a = randomRef(s1);
    if (r < 36) {
      // 같은 사람의 두 특징 (주제 포함)
      const cs = [-1, ...cats.map((_, i) => i)].filter((c) => c !== a.c);
      const c = pick(cs);
      if (c < 0 && rand(100) < (level === "hard" ? 80 : 50)) return null; // 주제를 직접 알려주는 힌트는 덜
      const b = refOf(s1, c);
      return { t: "same", a, b, is: true };
    }
    if (r < 56) {
      const cs = [-1, ...cats.map((_, i) => i)].filter((c) => c !== a.c && !cats[c]?.multi);
      const c = pick(cs);
      const b = refOf(s2, c);
      return { t: "same", a, b, is: false };
    }
    if (theme.pos && r < 88) {
      const b = randomRef(s2);
      if (a.c === b.c && a.v === b.v) return null;
      const k = rand(4);
      const sa = s1, sb = s2;
      if (k === 0) return sa === sb - 1 ? { t: "nextTo", a, b } : null;
      if (k === 1) return sa < sb ? { t: "before", a, b } : { t: "before", a: b, b: a };
      if (k === 2) return { t: "adjacent", a, b, is: Math.abs(sa - sb) === 1 };
      return { t: "end", a, is: sa === 0 || sa === n - 1 };
    }
    if (ageC >= 0 && a.c !== ageC) {
      const b = randomRef(s2);
      if (b.c === ageC || (a.c === b.c && a.v === b.v)) return null;
      return answerG[ageC][s1] > answerG[ageC][s2] ? { t: "older", a, b } : { t: "older", a: b, b: a };
    }
    return null;
  };
  const all = Array.from({ length: total }, (_, i) => i);
  return buildHints(all, answer, randomHint, test, { maxHints: n * cats.length + 4, tries: 6000 });
}

function refNoun(theme: Theme, cats: Category[], r: Ref) {
  return r.c < 0 ? theme.noun(r.v) : cats[r.c].values[r.v].noun;
}
function refPred(theme: Theme, cats: Category[], r: Ref, is: boolean) {
  if (r.c < 0) return is ? theme.pred(r.v) : theme.neg(r.v);
  const v = cats[r.c].values[r.v];
  return is ? v.pred : v.neg;
}
function sentence(h: H, theme: Theme, cats: Category[]): string {
  const A = (r: Ref) => refNoun(theme, cats, r);
  const top = (r: Ref) => josa(A(r), "은", "는");
  switch (h.t) {
    case "same":
      return `${top(h.a)} ${refPred(theme, cats, h.b, h.is)}`;
    case "nextTo":
      return `${top(h.a)} ${A(h.b)}${theme.pos!.nextTo}`;
    case "before":
      return `${top(h.a)} ${A(h.b)}${theme.pos!.before}`;
    case "adjacent":
      return h.is ? `${josa(A(h.a), "과", "와")} ${josa(A(h.b), "은", "는")} ${theme.pos!.adjacent}` : `${josa(A(h.a), "과", "와")} ${josa(A(h.b), "은", "는")} 붙어 있지 않다`;
    case "end":
      return h.is ? `${top(h.a)} ${theme.pos!.end}` : `${top(h.a)} 양쪽 끝이 아니다`;
    case "older":
      return `${top(h.a)} ${A(h.b)}보다 나이가 많다`;
  }
}

function assemble(level: VariantLevel, theme: Theme, cats: Category[], n: number, grid: number[][], hints: H[]): { puzzle: LogicPuzzle; secret: LogicSecret } {
  return {
    puzzle: {
      theme: { key: theme.key, title: theme.title, intro: theme.intro(n), subject: theme.subject, labels: theme.labels.slice(0, n) },
      categories: cats.map((c, ci) => ({
        key: c.key,
        name: c.name,
        values: c.values.map((v) => v.label),
        ...(c.multi ? { counts: c.values.map((_, vi) => grid[ci].filter((x) => x === vi).length) } : {}),
      })),
      hints: hints.map((h) => sentence(h, theme, cats)),
    },
    secret: { grid, ageCat: cats.findIndex((c) => c.key === "age") >= 0 ? cats.findIndex((c) => c.key === "age") : null },
  };
}

export const LOGIC_THEMES = THEMES.map((t) => ({ key: t.key, title: t.title, subject: t.subject, labels: t.labels, positional: !!t.pos }));
/** 문제 만들기에서 고를 수 있는 특징 (나이는 숫자가 매번 달라서 빼고, 성별은 인원 수를 자유롭게) */
export const LOGIC_CATEGORIES = [...CATEGORY_POOL.map((c) => ({ key: c.key, name: c.name, values: c.values.map((v) => v.label), multi: false })), { key: "gender", name: "성별", values: ["남자", "여자"], multi: true }];

export const logicEngine: VariantEngine<LogicPuzzle, LogicSecret, number[][]> & {
  generateWith(level: VariantLevel, themeKey?: string, catKeys?: string[]): { puzzle: LogicPuzzle; secret: LogicSecret };
  /** 문제 만들기: 출제자가 고른 상황·특징과 정답 표로 */
  fromAnswer(level: VariantLevel, themeKey: string, catKeys: string[], grid: number[][], labels?: string[][]): { puzzle: LogicPuzzle; secret: LogicSecret };
} = {
  generate(level) {
    return this.generateWith(level);
  },
  generateWith(level, themeKey, catKeys) {
    const deadline = Date.now() + 2500;
    while (Date.now() < deadline) {
      const { n, theme, cats } = setup(level, themeKey, catKeys);
      const grid = cats.map((c) => {
        if (!c.multi) return shuffle([...Array(n).keys()]);
        const [men] = genderCounts(n);
        return shuffle([...Array(n)].map((_, i) => (i < men ? 0 : 1)));
      });
      const hints = build(level, grid, theme, cats, n);
      if (hints) return assemble(level, theme, cats, n, grid, hints);
    }
    throw new Error("논리 표 문제를 만들지 못했어요.");
  },
  fromAnswer(level, themeKey, catKeys, grid, labels) {
    const theme = THEMES.find((t) => t.key === themeKey);
    if (!theme) throw new Error("없는 상황이에요.");
    const n = grid[0]?.length ?? 0;
    const cats = catKeys.map((k, ci) => {
      const base = k === "gender" ? GENDER : k === "age" ? ageCategory(n) : CATEGORY_POOL.find((c) => c.key === k);
      if (!base) throw new Error("없는 특징이에요.");
      if (base.multi) return base;
      // 출제자가 고른 값 이름 순서대로 (없으면 앞에서부터)
      const pickLabels = labels?.[ci];
      const values = pickLabels?.length ? pickLabels.map((l) => base.values.find((v) => v.label === l)!).filter(Boolean) : base.values.slice(0, n);
      if (values.length !== n) throw new Error("특징 값 개수가 맞지 않아요.");
      return { ...base, values };
    });
    const deadline = Date.now() + 3000;
    while (Date.now() < deadline) {
      const hints = build(level, grid, theme, cats, n);
      if (hints) return assemble(level, theme, cats, n, grid, hints);
    }
    throw new Error("이 표로는 문제를 만들지 못했어요.");
  },
  parseGuess(p, raw) {
    if (!Array.isArray(raw) || raw.length !== p.categories.length) return null;
    const n = p.theme.labels.length;
    const g = raw.map((row) => (Array.isArray(row) ? row.map(Number) : []));
    if (g.some((row, c) => row.length !== n || row.some((v) => !Number.isInteger(v) || v < -1 || v >= p.categories[c].values.length))) return null;
    return g;
  },
  check(p, s, g) {
    if (g.some((row) => row.some((v) => v < 0))) return { correct: false, closeness: 0, retry: "표의 빈칸을 모두 채워 주세요." };
    for (let c = 0; c < g.length; c++) {
      const counts = p.categories[c].counts;
      if (counts) {
        const bad = counts.some((k, v) => g[c].filter((x) => x === v).length !== k);
        if (bad) return { correct: false, closeness: 0, retry: `${p.categories[c].name}의 인원 수가 맞지 않아요 (${p.categories[c].values.map((v, i) => `${v} ${counts[i]}명`).join(", ")}).` };
      } else if (new Set(g[c]).size !== g[c].length) {
        return { correct: false, closeness: 0, retry: `${p.categories[c].name}에 같은 값이 두 번 들어갔어요.` };
      }
    }
    let hit = 0, all = 0;
    g.forEach((row, c) => row.forEach((v, i) => (all++, v === s.grid[c][i] && hit++)));
    return { correct: hit === all, closeness: hit / all };
  },
  reveal: (_p, s) => s.grid,
};
