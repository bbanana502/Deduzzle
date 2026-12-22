"use client";

import { useRef } from "react";
import type { ColorsPuzzle } from "@/lib/variants/colors";
import type { ArithPuzzle } from "@/lib/variants/arith";
import type { LogicPuzzle } from "@/lib/variants/logic";
import type { WordPuzzle } from "@/lib/variants/word";

type BoardProps<P, V> = { puzzle: P; value: V; onChange: (v: V) => void; disabled?: boolean };

// ── 색 순서 ──

export function Marble({ hex, size = "h-11 w-11", className = "" }: { hex: string; size?: string; className?: string }) {
  return <span className={`${size} inline-block rounded-full shadow-inner ring-2 ring-white/70 dark:ring-ink-900/70 ${className}`} style={{ background: `radial-gradient(circle at 35% 30%, #ffffffaa 0 12%, ${hex} 45%)` }} />;
}

/** 힌트 문장 속 색 이름에 색 점을 붙인다 */
export function colorText(text: string, palette: { name: string; hex: string }[]) {
  const re = new RegExp(`(${palette.map((p) => p.name).join("|")})`, "g");
  return text.split(re).map((part, i) => {
    const c = palette.find((p) => p.name === part);
    return c ? (
      <span key={i} className="inline-flex items-center gap-1 font-semibold">
        <Marble hex={c.hex} size="h-3 w-3" className="!ring-0" />
        {part}
      </span>
    ) : (
      <span key={i}>{part}</span>
    );
  });
}

export function ColorsBoard({ puzzle, value, onChange, disabled }: BoardProps<ColorsPuzzle, (number | null)[]>) {
  const used = new Set(value.filter((v): v is number => v !== null));
  const place = (c: number) => {
    const i = value.indexOf(null);
    if (i < 0 || used.has(c)) return;
    onChange(value.map((v, j) => (j === i ? c : v)));
  };
  return (
    <div className="flex flex-col items-center gap-5">
      <div className="flex flex-wrap justify-center gap-2 sm:gap-3">
        {value.map((v, i) => (
          <button
            key={i}
            type="button"
            disabled={disabled || v === null}
            onClick={() => onChange(value.map((x, j) => (j === i ? null : x)))}
            aria-label={`${i + 1}번째 칸: ${v === null ? "비어 있음" : puzzle.palette[v].name} (누르면 빼기)`}
            className="flex flex-col items-center gap-1"
          >
            <span className={`flex h-14 w-14 items-center justify-center rounded-full border-2 border-dashed transition ${v === null ? "border-ink-300 dark:border-ink-600" : "border-transparent"}`}>
              {v !== null && <Marble hex={puzzle.palette[v].hex} size="h-12 w-12" className="pop" />}
            </span>
            <span className="text-xs font-semibold tabular-nums text-ink-400">{i + 1}</span>
          </button>
        ))}
      </div>
      <div className="flex flex-wrap justify-center gap-2">
        {puzzle.palette.map((c, i) => (
          <button
            key={c.name}
            type="button"
            disabled={disabled || used.has(i)}
            onClick={() => place(i)}
            className="flex flex-col items-center gap-1 rounded-2xl px-2 py-1.5 transition hover:bg-ink-50 active:scale-95 disabled:opacity-25 dark:hover:bg-ink-800"
          >
            <Marble hex={c.hex} size="h-9 w-9" />
            <span className="text-xs font-semibold text-ink-600 dark:text-ink-300">{c.name}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

// ── 기호 연산 ──

export function ArithBoard({ puzzle, value, onChange, disabled }: BoardProps<ArithPuzzle, (number | null)[]>) {
  const refs = useRef<(HTMLInputElement | null)[]>([]);
  return (
    <div className="flex flex-wrap justify-center gap-3">
      {puzzle.letters.map((l, i) => (
        <label key={l} className="flex flex-col items-center gap-1.5">
          <span className="text-lg font-bold text-clay-600 dark:text-clay-300">{l}</span>
          <input
            ref={(el) => {
              refs.current[i] = el;
            }}
            value={value[i] ?? ""}
            disabled={disabled}
            inputMode="numeric"
            autoComplete="off"
            aria-label={`${l}의 숫자`}
            onFocus={(e) => e.target.select()}
            onChange={(e) => {
              const v = e.target.value.replace(/\D/g, "").slice(-1);
              onChange(value.map((x, j) => (j === i ? (v === "" ? null : Number(v)) : x)));
              if (v !== "") refs.current[i + 1]?.focus();
            }}
            onKeyDown={(e) => {
              if (e.key === "Backspace" && value[i] === null) refs.current[i - 1]?.focus();
            }}
            className="h-16 w-14 rounded-2xl border-2 border-ink-200 bg-paper text-center font-mono text-3xl font-bold text-ink-900 transition focus:border-sage-500 focus:bg-sage-50 focus:outline-none dark:border-ink-700 dark:bg-ink-950 dark:text-ink-50 dark:focus:bg-ink-900"
          />
        </label>
      ))}
    </div>
  );
}

// ── 논리 표 ──

export function LogicBoard({ puzzle, value, onChange, disabled }: BoardProps<LogicPuzzle, number[][]>) {
  const set = (c: number, s: number, v: number) => onChange(value.map((row, ci) => (ci === c ? row.map((x, si) => (si === s ? v : x)) : row)));
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[420px] border-separate border-spacing-1.5 text-sm">
        <thead>
          <tr>
            <th className="w-24 text-left text-xs font-semibold text-ink-400">{puzzle.theme.subject}</th>
            {puzzle.categories.map((c) => (
              <th key={c.key} className="text-left text-xs font-semibold text-ink-500">
                {c.name}
                {c.counts && <span className="ml-1 font-normal text-ink-400">({c.values.map((v, i) => `${v} ${c.counts![i]}`).join(" · ")})</span>}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {puzzle.theme.labels.map((label, s) => (
            <tr key={label}>
              <th scope="row" className="whitespace-nowrap rounded-xl bg-ink-100 px-3 py-2 text-left font-bold text-ink-700 dark:bg-ink-800 dark:text-ink-200">
                {label}
              </th>
              {puzzle.categories.map((c, ci) => {
                const v = value[ci]?.[s] ?? -1;
                const taken = !c.counts ? new Set(value[ci].filter((x, si) => si !== s && x >= 0)) : new Set<number>();
                return (
                  <td key={c.key}>
                    <select
                      value={v}
                      disabled={disabled}
                      onChange={(e) => set(ci, s, Number(e.target.value))}
                      aria-label={`${label}의 ${c.name}`}
                      className={`h-11 w-full rounded-xl border-2 bg-paper px-2.5 font-semibold transition focus:border-sage-500 focus:outline-none dark:bg-ink-950 ${v >= 0 ? "border-sage-300 text-ink-900 dark:border-sage-700 dark:text-ink-50" : "border-ink-200 text-ink-400 dark:border-ink-700"}`}
                    >
                      <option value={-1}>—</option>
                      {c.values.map((name, vi) => (
                        <option key={name} value={vi}>
                          {name}
                          {taken.has(vi) ? " (다른 칸에 있음)" : ""}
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
  );
}

// ── 한글 단어 ──

export function WordBoard({ puzzle, value, onChange, disabled, onSubmit }: BoardProps<WordPuzzle, string> & { onSubmit?: () => void }) {
  const chars = [...value.replace(/\s+/g, "")];
  return (
    <div className="flex flex-col items-center gap-4">
      <div className="flex gap-2" aria-hidden>
        {Array.from({ length: puzzle.length }, (_, i) => (
          <span key={i} className={`flex h-16 w-16 items-center justify-center rounded-2xl border-2 text-3xl font-bold transition ${chars[i] ? "border-sage-400 bg-sage-50 text-ink-900 dark:border-sage-700 dark:bg-sage-950/40 dark:text-ink-50" : "border-dashed border-ink-300 dark:border-ink-600"}`}>
            {chars[i] ?? ""}
          </span>
        ))}
      </div>
      <input
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value.slice(0, puzzle.length + 2))}
        onKeyDown={(e) => {
          if (e.key === "Enter" && !e.nativeEvent.isComposing) onSubmit?.();
        }}
        lang="ko"
        autoComplete="off"
        placeholder={`${puzzle.length}글자 낱말`}
        aria-label="정답 낱말"
        className="h-12 w-full max-w-xs rounded-2xl border-2 border-ink-200 bg-paper px-4 text-center text-lg font-semibold focus:border-sage-500 focus:outline-none dark:border-ink-700 dark:bg-ink-950"
      />
    </div>
  );
}
