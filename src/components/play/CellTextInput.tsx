"use client";

import { useGameStore } from "@/store/gameStore";

export const LETTERS = ["a", "b", "c", "d", "e", "f", "g", "h"];

/**
 * 문자 메모: 칸에 a, b, c… 같은 이름을 붙여 둔다.
 * 자유 메모에 "a + b = 9", "c > d"처럼 식을 세울 때 어느 칸인지 가리키는 용도.
 */
export function CellTextInput() {
  const textMode = useGameStore((s) => s.textMode);
  const digitCount = useGameStore((s) => s.digitCount);
  const selected = useGameStore((s) => s.selected);
  const cellText = useGameStore((s) => s.cellText);
  const setCellText = useGameStore((s) => s.setCellText);
  const moveSelection = useGameStore((s) => s.moveSelection);
  const toggleTextMode = useGameStore((s) => s.toggleTextMode);

  if (!textMode) return null;
  const letters = LETTERS.slice(0, Math.max(digitCount, 5));
  const current = cellText[selected] ?? "";

  const pick = (l: string) => {
    setCellText(selected, current === l ? "" : l);
    if (current !== l) moveSelection(1);
  };
  const autoName = () => {
    for (let i = 0; i < digitCount; i++) setCellText(i, LETTERS[i]);
  };
  const clearAll = () => {
    for (let i = 0; i < digitCount; i++) setCellText(i, "");
  };

  return (
    <div className="mt-3 flex flex-col gap-2.5 rounded-2xl border-2 border-clay-200 bg-clay-50 p-3 dark:border-clay-800 dark:bg-clay-950/40">
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-semibold text-clay-700 dark:text-clay-300">선택한 칸에 붙일 문자</span>
        <button type="button" onClick={toggleTextMode} className="h-9 rounded-xl bg-clay-600 px-4 text-sm font-semibold text-white hover:bg-clay-500">
          완료
        </button>
      </div>
      <div className="flex flex-wrap gap-1.5">
        {letters.map((l) => {
          const usedAt = cellText.indexOf(l);
          const on = current === l;
          return (
            <button
              key={l}
              type="button"
              onClick={() => pick(l)}
              aria-pressed={on}
              className={`h-11 w-11 rounded-xl font-mono text-xl font-bold italic transition active:scale-95 ${
                on
                  ? "bg-clay-600 text-white shadow-sm"
                  : usedAt >= 0
                  ? "bg-paper text-clay-300 ring-1 ring-clay-200 dark:bg-ink-900 dark:text-clay-700 dark:ring-clay-800"
                  : "bg-paper text-clay-700 shadow-sm ring-1 ring-clay-200 hover:bg-clay-100 dark:bg-ink-900 dark:text-clay-300 dark:ring-clay-800"
              }`}
            >
              {l}
            </button>
          );
        })}
      </div>
      <div className="flex flex-wrap gap-1.5 text-sm">
        <button type="button" onClick={autoName} className="rounded-lg px-2.5 py-1.5 font-medium text-clay-700 hover:bg-clay-100 dark:text-clay-300 dark:hover:bg-clay-900">
          왼쪽부터 a, b, c… 붙이기
        </button>
        <button type="button" onClick={() => setCellText(selected, "")} className="rounded-lg px-2.5 py-1.5 font-medium text-clay-700 hover:bg-clay-100 dark:text-clay-300 dark:hover:bg-clay-900">
          이 칸 지우기
        </button>
        <button type="button" onClick={clearAll} className="rounded-lg px-2.5 py-1.5 font-medium text-clay-700 hover:bg-clay-100 dark:text-clay-300 dark:hover:bg-clay-900">
          모두 지우기
        </button>
      </div>
      <p className="text-xs text-clay-600/80 dark:text-clay-400">키보드 a~h로도 붙일 수 있어요.</p>
    </div>
  );
}
