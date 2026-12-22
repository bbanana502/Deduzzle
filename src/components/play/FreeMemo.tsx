"use client";

import { useRef } from "react";
import { useGameStore } from "@/store/gameStore";
import { CandidateTable, clearCandidateRows } from "./CandidateTable";
/** 칸 이름: 왼쪽부터 a, b, c… (게임 시작 때 칸마다 자동으로 붙는다) */
export const LETTERS = ["a", "b", "c", "d", "e", "f", "g", "h"];

/** 식을 세울 때 자주 쓰는 기호 */
const SYMBOLS = ["+", "−", "×", "÷", "%", "=", "≠", "<", ">", "≤", "≥", "(", ")"];

/**
 * 자유 메모: 처음엔 작게, 아래 모서리를 끌어 늘릴 수 있다.
 * 칸 이름(a, b, c…)과 비교·계산 기호를 버튼으로 눌러 커서 자리에 넣는다.
 */
export function FreeMemo({ className = "" }: { className?: string }) {
  const freeNotes = useGameStore((s) => s.freeNotes);
  const setFreeNotes = useGameStore((s) => s.setFreeNotes);
  const gameId = useGameStore((s) => s.gameId);
  const digitCount = useGameStore((s) => s.digitCount);
  const ref = useRef<HTMLTextAreaElement>(null);

  const insert = (token: string) => {
    const el = ref.current;
    const start = el?.selectionStart ?? freeNotes.length;
    const end = el?.selectionEnd ?? freeNotes.length;
    // 기호는 앞뒤로 한 칸 띄워 읽기 쉽게 (괄호와 % 제외)
    const spaced = /[a-h()%]/.test(token) ? token : ` ${token} `;
    const next = freeNotes.slice(0, start) + spaced + freeNotes.slice(end);
    setFreeNotes(next);
    requestAnimationFrame(() => {
      el?.focus();
      const pos = start + spaced.length;
      el?.setSelectionRange(pos, pos);
    });
  };

  const key =
    "h-9 min-w-9 rounded-lg px-2 font-mono text-base font-semibold transition active:scale-95";

  return (
    <section className={`rounded-3xl border border-ink-200 bg-paper p-4 shadow-sm sm:p-5 dark:border-ink-800 dark:bg-ink-900 ${className}`}>
      <div className="mb-2 flex items-center justify-between">
        <h2 className="text-base font-bold text-ink-800 dark:text-ink-100">후보 표</h2>
        <button
          type="button"
          onClick={() => clearCandidateRows(gameId)}
          className="rounded-full px-3 py-1.5 text-sm font-medium text-sage-600 hover:bg-sage-50 dark:text-sage-300 dark:hover:bg-ink-800"
        >
          후보 지우기
        </button>
      </div>
      <p className="mb-3 text-xs text-ink-400">가능한 답을 한 줄에 하나씩 적어 두세요. 아니라고 밝혀지면 &lsquo;아님&rsquo;, 답 칸에 바로 넣으려면 &lsquo;넣기&rsquo;.</p>
      <CandidateTable />

      <h2 className="mb-2 mt-4 text-base font-bold text-ink-800 dark:text-ink-100">자유 메모</h2>

      <div className="mb-2 flex flex-wrap gap-1.5" aria-label="메모에 넣을 칸 이름과 기호">
        {LETTERS.slice(0, digitCount).map((l) => (
          <button
            key={l}
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => insert(l)}
            className={`${key} bg-clay-500 italic text-white hover:bg-clay-600`}
          >
            {l}
          </button>
        ))}
        <span className="mx-0.5 w-px self-stretch bg-ink-200 dark:bg-ink-700" />
        {SYMBOLS.map((s) => (
          <button
            key={s}
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => insert(s)}
            className={`${key} bg-ink-100 text-ink-700 hover:bg-ink-200 dark:bg-ink-800 dark:text-ink-200 dark:hover:bg-ink-700`}
          >
            {s}
          </button>
        ))}
      </div>

      <textarea
        ref={ref}
        value={freeNotes}
        onChange={(e) => setFreeNotes(e.target.value)}
        rows={3}
        placeholder={"예) a + b = 9\nc > d 이니까 c는 5 이상"}
        className="min-h-20 w-full resize-y rounded-2xl border border-ink-200 bg-ink-50 px-4 py-3 font-mono text-[15px] leading-relaxed text-ink-700 focus:border-sage-500 focus:outline-none dark:border-ink-700 dark:bg-ink-800 dark:text-ink-200"
      />
    </section>
  );
}
