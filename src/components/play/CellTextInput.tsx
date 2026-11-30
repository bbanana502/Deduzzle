"use client";

import { useGameStore } from "@/store/gameStore";

const PLACE = ["일", "십", "백", "천", "만", "십만", "백만", "천만"];
const QUICK = ["=", "≠", "<", ">", "?", "A", "B"];

/** 문자 메모 모드일 때 선택한 칸에 짧은 글자(예: "=일", "A")를 적는 입력줄 */
export function CellTextInput() {
  const textMode = useGameStore((s) => s.textMode);
  const digitCount = useGameStore((s) => s.digitCount);
  const selected = useGameStore((s) => s.selected);
  const text = useGameStore((s) => s.cellText[s.selected] ?? "");
  const setCellText = useGameStore((s) => s.setCellText);
  const toggleTextMode = useGameStore((s) => s.toggleTextMode);

  if (!textMode) return null;
  const place = `${PLACE[digitCount - 1 - selected]}의 자리`;

  return (
    <div className="mt-3 rounded-2xl border-2 border-clay-200 bg-clay-50 p-3 dark:border-clay-800 dark:bg-clay-950/40">
      <label htmlFor="cell-text" className="mb-2 block text-sm font-semibold text-clay-700 dark:text-clay-300">
        {place}에 적을 메모 <span className="font-normal text-clay-500">(6자까지 · 예: =일, A, ≠천)</span>
      </label>
      <div className="flex gap-2">
        <input
          id="cell-text"
          autoFocus
          value={text}
          maxLength={6}
          onChange={(e) => setCellText(selected, e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === "Escape") toggleTextMode();
          }}
          placeholder="메모"
          className="h-12 min-w-0 flex-1 rounded-xl border-2 border-clay-200 bg-paper px-3 text-lg focus:border-clay-500 focus:outline-none dark:border-clay-800 dark:bg-ink-900"
        />
        <button
          type="button"
          onClick={() => setCellText(selected, "")}
          className="h-12 rounded-xl px-3 text-sm font-medium text-clay-600 hover:bg-clay-100 dark:text-clay-300 dark:hover:bg-clay-900"
        >
          지우기
        </button>
        <button
          type="button"
          onClick={toggleTextMode}
          className="h-12 rounded-xl bg-clay-600 px-4 text-sm font-semibold text-white hover:bg-clay-500"
        >
          완료
        </button>
      </div>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {QUICK.map((q) => (
          <button
            key={q}
            type="button"
            onClick={() => setCellText(selected, (text + q).slice(0, 6))}
            className="h-9 min-w-9 rounded-lg bg-paper px-2 font-mono text-base font-semibold text-clay-700 shadow-sm hover:bg-clay-100 dark:bg-ink-900 dark:text-clay-300"
          >
            {q}
          </button>
        ))}
      </div>
    </div>
  );
}
