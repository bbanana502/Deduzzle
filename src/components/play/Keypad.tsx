"use client";

import type { ReactNode } from "react";
import { useGameStore } from "@/store/gameStore";

const icon = "h-5 w-5 fill-none stroke-current stroke-[1.8] [stroke-linecap:round] [stroke-linejoin:round] sm:h-7 sm:w-7";

/** 스도쿠 앱 스타일의 동그란 도구 버튼 (+ 선택적 배지) */
function RoundTool({
  label,
  onClick,
  active,
  disabled,
  badge,
  children,
}: {
  label: string;
  onClick: () => void;
  active?: boolean;
  disabled?: boolean;
  badge?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center gap-1 sm:gap-1.5">
      <button
        type="button"
        onClick={onClick}
        disabled={disabled}
        aria-pressed={active}
        aria-label={label}
        className={`relative flex h-12 w-12 items-center justify-center rounded-full transition active:scale-95 disabled:opacity-40 sm:h-14 sm:w-14
          ${
            active
              ? "bg-amber-100 text-amber-700 dark:bg-amber-900/60 dark:text-amber-300"
              : "bg-slate-100 text-indigo-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-indigo-300 dark:hover:bg-slate-700"
          }`}
      >
        {children}
        {badge !== undefined && (
          <span className="absolute -right-1 -top-1 flex h-6 min-w-6 items-center justify-center rounded-full px-1.5 text-[11px] font-bold leading-none">
            {badge}
          </span>
        )}
      </button>
      <span className="whitespace-nowrap text-[11px] font-medium text-slate-500 dark:text-slate-400">{label}</span>
    </div>
  );
}

export function Keypad({
  onSubmit,
  onHint,
  submitting,
  hintLoading,
  noMoreHints,
  extraHints,
}: {
  onSubmit: () => void;
  onHint: () => void;
  submitting: boolean;
  hintLoading: boolean;
  noMoreHints: boolean;
  extraHints: number;
}) {
  const guess = useGameStore((s) => s.guess);
  const pencilMode = useGameStore((s) => s.pencilMode);
  const textMode = useGameStore((s) => s.textMode);
  const inputDigit = useGameStore((s) => s.inputDigit);
  const deleteDigit = useGameStore((s) => s.deleteDigit);
  const clearGuess = useGameStore((s) => s.clearGuess);
  const togglePencilMode = useGameStore((s) => s.togglePencilMode);
  const toggleTextMode = useGameStore((s) => s.toggleTextMode);

  const complete = guess.length > 0 && guess.every((d) => d !== null);

  const digitButton = (d: number, extra = "") => (
    <button
      key={d}
      type="button"
      onClick={() => inputDigit(d)}
      className={`flex items-center justify-center rounded-xl font-light leading-none transition active:scale-95 ${extra}
        ${
          pencilMode
            ? "bg-amber-50 text-amber-600 hover:bg-amber-100 dark:bg-amber-950/50 dark:text-amber-300"
            : "bg-slate-100 text-indigo-600 hover:bg-indigo-100 dark:bg-slate-800 dark:text-indigo-300 dark:hover:bg-slate-700"
        }`}
    >
      {d}
    </button>
  );

  return (
    <div className="flex flex-col gap-3 sm:gap-4">
      <div className="flex justify-between gap-1 px-1">
        <RoundTool label="숫자 삭제" onClick={deleteDigit}>
          <svg viewBox="0 0 24 24" className={icon}>
            <path d="M20 5H9l-6 7 6 7h11a1 1 0 0 0 1-1V6a1 1 0 0 0-1-1ZM17 9l-6 6M11 9l6 6" />
          </svg>
        </RoundTool>
        <RoundTool label="전체 삭제" onClick={clearGuess}>
          <svg viewBox="0 0 24 24" className={icon}>
            <path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14M10 10v6M14 10v6" />
          </svg>
        </RoundTool>
        <RoundTool
          label="숫자 메모"
          onClick={togglePencilMode}
          active={pencilMode}
          badge={
            <span className={pencilMode ? "rounded-full bg-amber-500 px-1.5 py-1 text-white" : "rounded-full bg-slate-400 px-1.5 py-1 text-white"}>
              {pencilMode ? "ON" : "OFF"}
            </span>
          }
        >
          <svg viewBox="0 0 24 24" className={icon}>
            <path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16v4ZM13.5 6.5l4 4" />
          </svg>
        </RoundTool>
        <RoundTool label="문자 메모" onClick={toggleTextMode} active={textMode}>
          <svg viewBox="0 0 24 24" className={icon}>
            <path d="M4 7V5h16v2M12 5v14M9 19h6" />
          </svg>
        </RoundTool>
        <RoundTool
          label={noMoreHints ? "힌트 없음" : "힌트"}
          onClick={onHint}
          disabled={hintLoading || noMoreHints}
          badge={
            extraHints > 0 ? (
              <span className="flex h-6 min-w-6 items-center justify-center rounded-full bg-indigo-600 px-1.5 text-white">+{extraHints}</span>
            ) : undefined
          }
        >
          <svg viewBox="0 0 24 24" className={`${icon} ${hintLoading ? "animate-pulse" : ""}`}>
            <path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.4 1 1.1 1 1.8V16h5v-.3c0-.7.4-1.4 1-1.8A6 6 0 0 0 12 3Z" />
          </svg>
        </RoundTool>
      </div>

      {/* 모바일: 5×2, 데스크톱: 스도쿠처럼 3×3 + 0 */}
      <div className="grid grid-cols-5 gap-2 lg:hidden">
        {[1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map((d) => digitButton(d, "h-14 text-3xl sm:h-16 sm:text-4xl"))}
      </div>
      <div className="hidden grid-cols-3 gap-2.5 lg:grid">
        {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((d) => digitButton(d, "aspect-[4/3] text-5xl"))}
        {digitButton(0, "col-start-2 aspect-[4/3] text-5xl")}
      </div>

      <button
        type="button"
        onClick={onSubmit}
        disabled={!complete || submitting}
        className="h-14 rounded-xl bg-indigo-600 text-lg sm:h-16 sm:text-xl font-semibold text-white shadow-sm transition hover:bg-indigo-500 active:scale-[0.99] disabled:bg-indigo-300 disabled:text-white/90 dark:disabled:bg-slate-700"
      >
        {submitting ? "확인 중..." : complete ? "정답 제출" : "칸을 모두 채우세요"}
      </button>
    </div>
  );
}
