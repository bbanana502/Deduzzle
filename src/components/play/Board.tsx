"use client";

import { useGameStore } from "@/store/gameStore";

const PLACE = ["일", "십", "백", "천", "만", "십만", "백만", "천만"];
/** 칸 안 연필 메모 배치: 스도쿠처럼 1~9를 3×3으로, 0은 맨 아래 가운데 */
const PENCIL_LAYOUT: (number | null)[] = [1, 2, 3, 4, 5, 6, 7, 8, 9, null, 0, null];

/** 스도쿠처럼 큰 숫자 칸. 빈 칸에는 연필 메모(후보 숫자)가 작게 보인다. */
export function Board() {
  const digitCount = useGameStore((s) => s.digitCount);
  const guess = useGameStore((s) => s.guess);
  const selected = useGameStore((s) => s.selected);
  const pencil = useGameStore((s) => s.pencil);
  const pencilMode = useGameStore((s) => s.pencilMode);
  const select = useGameStore((s) => s.select);

  return (
    <div
      className="grid gap-1.5 sm:gap-2"
      style={{ gridTemplateColumns: `repeat(${digitCount}, minmax(0, 1fr))` }}
      role="group"
      aria-label="정답 입력 칸"
    >
      {guess.map((value, pos) => {
        const isSelected = pos === selected;
        const marks = pencil[pos] ?? [];
        return (
          <div key={pos} className="flex flex-col items-center gap-1.5">
            <button
              type="button"
              onClick={() => select(pos)}
              aria-label={`${PLACE[digitCount - 1 - pos]}의 자리${value !== null ? `, ${value}` : ", 비어 있음"}`}
              aria-pressed={isSelected}
              className={`relative flex aspect-[4/5] w-full max-w-14 sm:max-w-16 items-center justify-center rounded-xl border-2 transition
                ${
                  isSelected
                    ? pencilMode
                      ? "border-amber-400 bg-amber-50 shadow-[0_0_0_4px_rgba(251,191,36,0.25)] dark:bg-amber-950/40"
                      : "border-indigo-500 bg-indigo-50 shadow-[0_0_0_4px_rgba(99,102,241,0.2)] dark:bg-indigo-950/50"
                    : "border-slate-200 bg-white hover:border-slate-300 dark:border-slate-700 dark:bg-slate-900"
                }`}
            >
              {value !== null ? (
                <span className="font-mono text-[28px] font-bold text-slate-900 sm:text-4xl dark:text-white">
                  {value}
                </span>
              ) : (
                <span className="grid h-full w-full grid-cols-3 grid-rows-4 place-items-center p-1 sm:p-1.5">
                  {PENCIL_LAYOUT.map((d, k) => (
                    <span
                      key={k}
                      className={`font-mono text-[9px] leading-none sm:text-xs ${
                        d !== null && marks[d]
                          ? "font-bold text-indigo-600 dark:text-indigo-300"
                          : "text-transparent"
                      }`}
                    >
                      {d ?? ""}
                    </span>
                  ))}
                </span>
              )}
            </button>
            <span
              className={`text-xs font-medium ${
                isSelected ? "text-indigo-600 dark:text-indigo-300" : "text-slate-400"
              }`}
            >
              {PLACE[digitCount - 1 - pos]}
            </span>
          </div>
        );
      })}
    </div>
  );
}
