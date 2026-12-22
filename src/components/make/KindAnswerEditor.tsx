"use client";

import { COLORS, COLORS_SIZE } from "@/lib/variants/colors";
import { ARITH_LETTERS, ARITH_SIZE } from "@/lib/variants/arith";
import { LOGIC_CATEGORIES, LOGIC_SIZE, LOGIC_THEMES } from "@/lib/variants/logic";
import { LEVEL_NAME, KIND_META } from "@/lib/variants/meta";
import { VARIANT_LEVELS, type VariantKind, type VariantLevel } from "@/lib/variants/common";
import { ArithBoard, ColorsBoard } from "../variants/boards";

export type KindDraft = {
  level: VariantLevel;
  colors: (number | null)[];
  arith: (number | null)[];
  logicTheme: string;
  logicCats: string[];
  /** logicGrid[c][s] = 고른 값 이름 */
  logicGrid: string[][];
  word: string;
};

export function emptyDraft(level: VariantLevel = "normal"): KindDraft {
  return {
    level,
    colors: Array(COLORS_SIZE[level].slots).fill(null),
    arith: Array(ARITH_SIZE[level]).fill(null),
    logicTheme: LOGIC_THEMES[0].key,
    logicCats: [],
    logicGrid: [],
    word: "",
  };
}

const shuffle = <T,>(a: T[]) => [...a].sort(() => Math.random() - 0.5);

/** 서버로 보낼 정답 (빈칸이 있으면 오류 문구) */
export function draftAnswer(kind: VariantKind, d: KindDraft): { answer: unknown } | { error: string } {
  switch (kind) {
    case "colors":
      return d.colors.some((c) => c === null) ? { error: "구슬을 모든 칸에 놓아 주세요." } : { answer: { level: d.level, order: d.colors } };
    case "arith":
      if (d.arith.some((v) => v === null)) return { error: "모든 글자에 숫자를 정해 주세요." };
      if (new Set(d.arith).size !== d.arith.length) return { error: "글자마다 서로 다른 숫자여야 해요." };
      return { answer: { values: d.arith } };
    case "logic": {
      const { n, m } = LOGIC_SIZE[d.level];
      if (d.logicCats.length !== m) return { error: `특징을 ${m}가지 골라 주세요.` };
      const labels: string[][] = [];
      const grid: number[][] = [];
      for (let c = 0; c < m; c++) {
        const cat = LOGIC_CATEGORIES.find((x) => x.key === d.logicCats[c])!;
        const row = (d.logicGrid[c] ?? []).slice(0, n);
        if (row.length < n || row.some((v) => !v)) return { error: "정답 표의 빈칸을 모두 채워 주세요." };
        if (cat.multi) {
          grid.push(row.map((v) => cat.values.indexOf(v)));
          labels.push([]);
        } else {
          if (new Set(row).size !== n) return { error: `${cat.name}은(는) 사람마다 달라야 해요.` };
          const used = cat.values.filter((v) => row.includes(v));
          labels.push(used);
          grid.push(row.map((v) => used.indexOf(v)));
        }
      }
      return { answer: { level: d.level, theme: d.logicTheme, cats: d.logicCats, labels, grid } };
    }
    case "word": {
      const w = d.word.replace(/\s+/g, "");
      return /^[가-힣]{2,4}$/.test(w) ? { answer: { word: w } } : { error: "한글 2~4글자 낱말로 정해 주세요." };
    }
  }
}

const chip = (on: boolean) =>
  `rounded-full px-3.5 py-1.5 text-sm font-semibold transition ${on ? "bg-sage-600 text-white shadow-sm" : "bg-ink-100 text-ink-600 hover:bg-ink-200 dark:bg-ink-800 dark:text-ink-300"}`;

/** 새 퍼즐 종류의 정답 정하기 */
export function KindAnswerEditor({ kind, draft, onChange }: { kind: VariantKind; draft: KindDraft; onChange: (d: KindDraft) => void }) {
  const set = (p: Partial<KindDraft>) => onChange({ ...draft, ...p });
  const setLevel = (level: VariantLevel) => onChange({ ...emptyDraft(level), logicTheme: draft.logicTheme, word: draft.word });
  const showLevel = kind !== "word";

  return (
    <div className="flex flex-col gap-4">
      {showLevel && (
        <div className="flex flex-col gap-2">
          <span className="text-base font-bold text-ink-800 dark:text-ink-100">크기</span>
          <div className="grid grid-cols-3 gap-2">
            {VARIANT_LEVELS.map((lv) => (
              <button key={lv} type="button" onClick={() => setLevel(lv)} aria-pressed={draft.level === lv} className={`flex flex-col items-center rounded-2xl px-2 py-2.5 text-sm font-semibold transition ${draft.level === lv ? "bg-sage-600 text-white shadow-sm" : "bg-ink-100 text-ink-600 hover:bg-ink-200 dark:bg-ink-800 dark:text-ink-300"}`}>
                {LEVEL_NAME[lv]}
                <span className={`text-[11px] font-normal ${draft.level === lv ? "text-white/80" : "text-ink-400"}`}>{KIND_META[kind].levels[lv]}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {kind === "colors" && (
        <div className="flex flex-col gap-2">
          <span className="text-base font-bold text-ink-800 dark:text-ink-100">정답 순서</span>
          <span className="text-xs text-ink-400">색을 눌러 왼쪽 칸부터 놓아요. 놓은 구슬을 누르면 빠져요.</span>
          <ColorsBoard puzzle={{ slots: COLORS_SIZE[draft.level].slots, palette: COLORS.slice(0, COLORS_SIZE[draft.level].colors).map((c) => ({ ...c })), hints: [] }} value={draft.colors} onChange={(colors) => set({ colors })} />
        </div>
      )}

      {kind === "arith" && (
        <div className="flex flex-col gap-2">
          <span className="text-base font-bold text-ink-800 dark:text-ink-100">글자마다 숨길 숫자</span>
          <span className="text-xs text-ink-400">0~9 중 서로 다른 숫자로 정해요.</span>
          <ArithBoard puzzle={{ letters: ARITH_LETTERS.slice(0, ARITH_SIZE[draft.level]), hints: [] }} value={draft.arith} onChange={(arith) => set({ arith })} />
        </div>
      )}

      {kind === "logic" && <LogicEditor draft={draft} set={set} />}

      {kind === "word" && (
        <label className="flex flex-col gap-2">
          <span className="text-base font-bold text-ink-800 dark:text-ink-100">숨길 낱말</span>
          <input value={draft.word} onChange={(e) => set({ word: e.target.value.slice(0, 6) })} lang="ko" autoComplete="off" placeholder="예: 고양이 (한글 2~4글자)" className="h-14 rounded-2xl border-2 border-ink-200 bg-paper px-4 text-2xl font-bold tracking-widest placeholder:text-base placeholder:font-normal placeholder:tracking-normal focus:border-sage-500 focus:outline-none dark:border-ink-700 dark:bg-ink-950" />
          <span className="text-xs text-ink-400">2글자는 보통, 3~4글자는 어려움이 돼요. 흔히 쓰는 낱말일수록 공정해요.</span>
        </label>
      )}
    </div>
  );
}

function LogicEditor({ draft, set }: { draft: KindDraft; set: (p: Partial<KindDraft>) => void }) {
  const { n, m } = LOGIC_SIZE[draft.level];
  const theme = LOGIC_THEMES.find((t) => t.key === draft.logicTheme) ?? LOGIC_THEMES[0];
  const toggleCat = (key: string) => {
    const has = draft.logicCats.includes(key);
    if (!has && draft.logicCats.length >= m) return;
    const cats = has ? draft.logicCats.filter((k) => k !== key) : [...draft.logicCats, key];
    set({ logicCats: cats, logicGrid: cats.map((k) => draft.logicGrid[draft.logicCats.indexOf(k)] ?? []) });
  };
  const setCell = (c: number, s: number, v: string) => set({ logicGrid: draft.logicCats.map((_, ci) => Array.from({ length: n }, (_, si) => (ci === c && si === s ? v : draft.logicGrid[ci]?.[si] ?? ""))) });
  const randomFill = () =>
    set({
      logicGrid: draft.logicCats.map((k) => {
        const cat = LOGIC_CATEGORIES.find((x) => x.key === k)!;
        return cat.multi ? Array.from({ length: n }, () => cat.values[Math.floor(Math.random() * 2)]) : shuffle(cat.values).slice(0, n);
      }),
    });

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <span className="text-base font-bold text-ink-800 dark:text-ink-100">상황</span>
        <div className="flex flex-wrap gap-1.5">
          {LOGIC_THEMES.map((t) => (
            <button key={t.key} type="button" onClick={() => set({ logicTheme: t.key })} aria-pressed={draft.logicTheme === t.key} className={chip(draft.logicTheme === t.key)}>
              {t.title}
            </button>
          ))}
        </div>
      </div>
      <div className="flex flex-col gap-2">
        <span className="text-base font-bold text-ink-800 dark:text-ink-100">
          특징 {m}가지 <span className="text-sm font-normal text-ink-400">{draft.logicCats.length}/{m}</span>
        </span>
        <div className="flex flex-wrap gap-1.5">
          {LOGIC_CATEGORIES.map((c) => {
            const on = draft.logicCats.includes(c.key);
            return (
              <button key={c.key} type="button" onClick={() => toggleCat(c.key)} aria-pressed={on} disabled={!on && draft.logicCats.length >= m} className={`${chip(on)} disabled:opacity-40`}>
                {c.name}
              </button>
            );
          })}
        </div>
      </div>
      {draft.logicCats.length === m && (
        <div className="fade-up flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <span className="text-base font-bold text-ink-800 dark:text-ink-100">정답 표</span>
            <button type="button" onClick={randomFill} className="rounded-full px-3 py-1.5 text-xs font-semibold text-sage-700 ring-1 ring-sage-200 hover:bg-sage-50 dark:text-sage-300 dark:ring-sage-800 dark:hover:bg-ink-800">
              무작위로 채우기
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[380px] border-separate border-spacing-1.5 text-sm">
              <thead>
                <tr>
                  <th className="w-24 text-left text-xs font-semibold text-ink-400">{theme.subject}</th>
                  {draft.logicCats.map((k) => (
                    <th key={k} className="text-left text-xs font-semibold text-ink-500">
                      {LOGIC_CATEGORIES.find((c) => c.key === k)!.name}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {theme.labels.slice(0, n).map((label, s) => (
                  <tr key={label}>
                    <th scope="row" className="whitespace-nowrap rounded-xl bg-ink-100 px-3 py-2 text-left font-bold text-ink-700 dark:bg-ink-800 dark:text-ink-200">
                      {label}
                    </th>
                    {draft.logicCats.map((k, ci) => {
                      const cat = LOGIC_CATEGORIES.find((c) => c.key === k)!;
                      const v = draft.logicGrid[ci]?.[s] ?? "";
                      return (
                        <td key={k}>
                          <select value={v} onChange={(e) => setCell(ci, s, e.target.value)} aria-label={`${label}의 ${cat.name}`} className={`h-11 w-full rounded-xl border-2 bg-paper px-2.5 font-semibold focus:border-sage-500 focus:outline-none dark:bg-ink-950 ${v ? "border-sage-300 dark:border-sage-700" : "border-ink-200 text-ink-400 dark:border-ink-700"}`}>
                            <option value="">—</option>
                            {cat.values.map((name) => (
                              <option key={name} value={name}>
                                {name}
                              </option>
                            ))}
                          </select>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
