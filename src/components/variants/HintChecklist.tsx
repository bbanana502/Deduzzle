"use client";

import { useEffect, useState } from "react";

/** 힌트 목록: 눌러서 '썼음'으로 흐리게 (판마다 이 기기에 저장) */
export function HintChecklist({ gameId, hints, render }: { gameId: string; hints: string[]; render?: (h: string) => React.ReactNode }) {
  const key = `deduzzle:vhints:${gameId}`;
  const [done, setDone] = useState<boolean[]>([]);
  useEffect(() => {
    try {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setDone(JSON.parse(localStorage.getItem(key) ?? "[]"));
    } catch {}
  }, [key]);
  const toggle = (i: number) =>
    setDone((d) => {
      const next = [...d];
      next[i] = !next[i];
      try {
        localStorage.setItem(key, JSON.stringify(next));
      } catch {}
      return next;
    });
  return (
    <ol className="flex flex-col gap-1.5">
      {hints.map((h, i) => (
        <li key={i} className="fade-up" style={{ "--d": `${Math.min(i, 10) * 30}ms` } as React.CSSProperties}>
          <button
            type="button"
            onClick={() => toggle(i)}
            aria-pressed={!!done[i]}
            className={`flex w-full items-start gap-3 rounded-xl px-3.5 py-2.5 text-left text-[15px] leading-snug transition ${done[i] ? "bg-transparent text-ink-300 line-through dark:text-ink-600" : "bg-ink-50 text-ink-800 hover:bg-ink-100 dark:bg-ink-800/70 dark:text-ink-100 dark:hover:bg-ink-800"}`}
          >
            <span className="mt-0.5 w-5 shrink-0 text-right text-xs font-bold tabular-nums text-ink-400">{i + 1}</span>
            <span className="min-w-0 flex-1">{render ? render(h) : h}</span>
          </button>
        </li>
      ))}
    </ol>
  );
}
