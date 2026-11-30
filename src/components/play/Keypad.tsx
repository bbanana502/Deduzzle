"use client";

import type { ReactNode } from "react";
import { useGameStore } from "@/store/gameStore";

function ToolButton({
  label,
  onClick,
  active,
  disabled,
  children,
}: {
  label: string;
  onClick: () => void;
  active?: boolean;
  disabled?: boolean;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-pressed={active}
      className={`flex h-14 flex-col items-center justify-center gap-0.5 rounded-2xl sm:h-16 sm:gap-1 text-xs font-semibold transition active:scale-95 disabled:opacity-40
        ${
          active
            ? "bg-amber-100 text-amber-700 dark:bg-amber-900/50 dark:text-amber-300"
            : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
        }`}
    >
      <span className="h-6 w-6" aria-hidden>
        {children}
      </span>
      {label}
    </button>
  );
}

const icon = "h-6 w-6 fill-none stroke-current stroke-2 [stroke-linecap:round] [stroke-linejoin:round]";

export function Keypad({
  onSubmit,
  onHint,
  submitting,
  hintLoading,
  noMoreHints,
}: {
  onSubmit: () => void;
  onHint: () => void;
  submitting: boolean;
  hintLoading: boolean;
  noMoreHints: boolean;
}) {
  const guess = useGameStore((s) => s.guess);
  const pencilMode = useGameStore((s) => s.pencilMode);
  const inputDigit = useGameStore((s) => s.inputDigit);
  const erase = useGameStore((s) => s.erase);
  const clearGuess = useGameStore((s) => s.clearGuess);
  const togglePencilMode = useGameStore((s) => s.togglePencilMode);

  const complete = guess.length > 0 && guess.every((d) => d !== null);

  return (
    <div className="flex flex-col gap-3">
      <div className="grid grid-cols-4 gap-1">
        <ToolButton label="지우기" onClick={erase}>
          <svg viewBox="0 0 24 24" className={icon}>
            <path d="M20 5H9l-6 7 6 7h11a1 1 0 0 0 1-1V6a1 1 0 0 0-1-1ZM17 9l-6 6M11 9l6 6" />
          </svg>
        </ToolButton>
        <ToolButton label={pencilMode ? "메모 켜짐" : "메모"} onClick={togglePencilMode} active={pencilMode}>
          <svg viewBox="0 0 24 24" className={icon}>
            <path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16v4ZM13.5 6.5l4 4" />
          </svg>
        </ToolButton>
        <ToolButton label="전체 지우기" onClick={clearGuess}>
          <svg viewBox="0 0 24 24" className={icon}>
            <path d="M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5" />
          </svg>
        </ToolButton>
        <ToolButton
          label={noMoreHints ? "힌트 없음" : hintLoading ? "불러오는 중" : "힌트 +1"}
          onClick={onHint}
          disabled={hintLoading || noMoreHints}
        >
          <svg viewBox="0 0 24 24" className={icon}>
            <path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.4 1 1.1 1 1.8V16h5v-.3c0-.7.4-1.4 1-1.8A6 6 0 0 0 12 3Z" />
          </svg>
        </ToolButton>
      </div>

      <div className="grid grid-cols-5 gap-2">
        {[1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map((d) => (
          <button
            key={d}
            type="button"
            onClick={() => inputDigit(d)}
            className={`h-14 rounded-2xl font-mono text-2xl font-bold transition active:scale-95 sm:h-16 sm:text-3xl
              ${
                pencilMode
                  ? "bg-amber-50 text-amber-700 hover:bg-amber-100 dark:bg-amber-950/40 dark:text-amber-300"
                  : "bg-indigo-50 text-indigo-700 hover:bg-indigo-100 dark:bg-indigo-950/60 dark:text-indigo-200 dark:hover:bg-indigo-900"
              }`}
          >
            {d}
          </button>
        ))}
      </div>

      <button
        type="button"
        onClick={onSubmit}
        disabled={!complete || submitting}
        className="h-14 rounded-2xl bg-indigo-600 text-lg font-bold text-white shadow-sm transition hover:bg-indigo-500 active:scale-[0.99] disabled:bg-slate-300 disabled:text-slate-500 dark:disabled:bg-slate-800"
      >
        {submitting ? "확인 중..." : "정답 제출"}
      </button>
    </div>
  );
}
