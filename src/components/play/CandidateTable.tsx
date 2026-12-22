"use client";

import { useEffect, useRef, useState } from "react";
import { useGameStore } from "@/store/gameStore";

type Row = { id: number; digits: (number | null)[]; out: boolean };
const START_ROWS = 3;
const MAX_ROWS = 30;
const key = (gameId: string) => `deduzzle:cands:${gameId}`;

let seq = 0;
const emptyRow = (n: number): Row => ({ id: ++seq, digits: Array(n).fill(null), out: false });

function load(gameId: string | null, n: number): Row[] {
  if (gameId) {
    try {
      const saved = JSON.parse(localStorage.getItem(key(gameId)) ?? "null") as { digits: (number | null)[]; out: boolean }[] | null;
      if (Array.isArray(saved) && saved.length) return saved.map((r) => ({ id: ++seq, digits: Array.from({ length: n }, (_, i) => r.digits?.[i] ?? null), out: !!r.out }));
    } catch {}
  }
  return Array.from({ length: START_ROWS }, () => emptyRow(n));
}

/**
 * 후보 표: 가능한 답을 한 줄에 하나씩 적는다 (예: 240 / 230 / 235).
 * 숫자는 가로로 자릿수만큼, 후보는 세로로 쌓인다. 아니라고 밝혀지면 '지움'으로 줄을 긋고,
 * '넣기'를 누르면 그 후보가 답 칸에 들어간다. 판마다 이 기기에 저장된다.
 */
export function CandidateTable() {
  const digitCount = useGameStore((s) => s.digitCount);
  const gameId = useGameStore((s) => s.gameId);
  const [rows, setRows] = useState<Row[]>([]);
  const cells = useRef(new Map<string, HTMLInputElement>());

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setRows(load(gameId, digitCount));
    const onClear = () => setRows(load(null, digitCount));
    window.addEventListener("deduzzle:cands-cleared", onClear);
    return () => window.removeEventListener("deduzzle:cands-cleared", onClear);
  }, [gameId, digitCount]);

  useEffect(() => {
    if (!gameId || !rows.length) return;
    try {
      localStorage.setItem(key(gameId), JSON.stringify(rows.map(({ digits, out }) => ({ digits, out }))));
    } catch {}
  }, [rows, gameId]);

  const focus = (rowId: number, pos: number) => cells.current.get(`${rowId}:${pos}`)?.focus();
  const setDigit = (rowId: number, pos: number, d: number | null) =>
    setRows((rs) => rs.map((r) => (r.id === rowId ? { ...r, digits: r.digits.map((x, i) => (i === pos ? d : x)) } : r)));
  const patch = (rowId: number, p: Partial<Row>) => setRows((rs) => rs.map((r) => (r.id === rowId ? { ...r, ...p } : r)));
  const addRow = () => {
    const r = emptyRow(digitCount);
    setRows((rs) => (rs.length >= MAX_ROWS ? rs : [...rs, r]));
    requestAnimationFrame(() => focus(r.id, 0));
  };

  return (
    <div className="flex flex-col gap-1.5">
      {rows.map((r, idx) => {
        const full = r.digits.every((d) => d !== null);
        return (
          <div key={r.id} className="fade-up flex items-center gap-2" style={{ "--d": `${Math.min(idx, 6) * 25}ms` } as React.CSSProperties}>
            <span className="w-5 shrink-0 text-right text-xs font-semibold tabular-nums text-ink-400">{idx + 1}</span>
            <div className={`relative flex gap-1 ${r.out ? "opacity-40" : ""}`}>
              {r.digits.map((d, pos) => (
                <input
                  key={pos}
                  ref={(el) => {
                    if (el) cells.current.set(`${r.id}:${pos}`, el);
                    else cells.current.delete(`${r.id}:${pos}`);
                  }}
                  value={d ?? ""}
                  inputMode="numeric"
                  autoComplete="off"
                  aria-label={`후보 ${idx + 1}의 ${pos + 1}번째 숫자`}
                  onFocus={(e) => e.target.select()}
                  onChange={(e) => {
                    const v = e.target.value.replace(/\D/g, "").slice(-1);
                    setDigit(r.id, pos, v === "" ? null : Number(v));
                    if (v !== "" && pos < digitCount - 1) focus(r.id, pos + 1);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Backspace" && d === null && pos > 0) focus(r.id, pos - 1);
                    else if (e.key === "ArrowLeft" && pos > 0) focus(r.id, pos - 1);
                    else if (e.key === "ArrowRight" && pos < digitCount - 1) focus(r.id, pos + 1);
                    else if (e.key === "Enter") {
                      e.preventDefault();
                      const next = rows[idx + 1];
                      if (next) focus(next.id, 0);
                      else addRow();
                    }
                  }}
                  className="h-10 w-9 rounded-lg border-2 border-ink-200 bg-paper text-center font-mono text-lg font-bold text-ink-800 transition focus:border-sage-500 focus:bg-sage-50 focus:outline-none sm:w-10 dark:border-ink-700 dark:bg-ink-950 dark:text-ink-100 dark:focus:bg-ink-900"
                />
              ))}
              {r.out && <span aria-hidden className="pointer-events-none absolute inset-x-0 top-1/2 h-0.5 -translate-y-1/2 bg-clay-500" />}
            </div>
            <div className="ml-auto flex shrink-0 gap-1">
              <button
                type="button"
                disabled={!full || r.out}
                onClick={() => useGameStore.setState({ guess: [...r.digits], selected: digitCount - 1 })}
                title="이 후보를 답 칸에 넣기"
                className="rounded-full px-2.5 py-1 text-xs font-semibold text-sage-700 transition hover:bg-sage-50 disabled:opacity-30 dark:text-sage-300 dark:hover:bg-ink-800"
              >
                넣기
              </button>
              <button
                type="button"
                onClick={() => patch(r.id, { out: !r.out })}
                aria-pressed={r.out}
                className={`rounded-full px-2.5 py-1 text-xs font-semibold transition ${r.out ? "bg-clay-100 text-clay-700 dark:bg-clay-950 dark:text-clay-300" : "text-ink-500 hover:bg-ink-100 dark:hover:bg-ink-800"}`}
              >
                {r.out ? "되살리기" : "아님"}
              </button>
              <button
                type="button"
                onClick={() => setRows((rs) => (rs.length > 1 ? rs.filter((x) => x.id !== r.id) : [emptyRow(digitCount)]))}
                aria-label={`후보 ${idx + 1} 줄 지우기`}
                className="rounded-full px-2 py-1 text-xs text-ink-400 transition hover:bg-ink-100 hover:text-ink-700 dark:hover:bg-ink-800"
              >
                <svg viewBox="0 0 24 24" aria-hidden className="h-3.5 w-3.5 fill-none stroke-current stroke-2 [stroke-linecap:round]"><path d="M6 6l12 12M18 6 6 18" /></svg>
              </button>
            </div>
          </div>
        );
      })}
      <button
        type="button"
        onClick={addRow}
        disabled={rows.length >= MAX_ROWS}
        className="mt-1 h-10 rounded-xl border-2 border-dashed border-ink-200 text-sm font-semibold text-ink-500 transition hover:border-sage-400 hover:text-sage-700 disabled:opacity-40 dark:border-ink-700"
      >
        + 후보 줄 추가
      </button>
    </div>
  );
}

/** 후보 표 비우기 (지금 판) */
export function clearCandidateRows(gameId: string | null) {
  if (!gameId) return;
  try {
    localStorage.removeItem(key(gameId));
  } catch {}
  window.dispatchEvent(new Event("deduzzle:cands-cleared"));
}
