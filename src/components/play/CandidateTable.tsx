"use client";

import { useGameStore } from "@/store/gameStore";
import { LETTERS } from "./FreeMemo";

const DIGITS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];

/**
 * 후보 표: 줄은 칸(a, b, c…), 열은 숫자 0~9.
 * 눌러서 그 칸에 올 수 있는 숫자를 표시한다. 칸 위의 연필 메모와 같은 데이터라 양쪽이 같이 바뀐다.
 */
export function CandidateTable() {
  const digitCount = useGameStore((s) => s.digitCount);
  const pencil = useGameStore((s) => s.pencil);
  const togglePencil = useGameStore((s) => s.togglePencil);

  return (
    <div className="overflow-x-auto">
      <table className="w-full border-separate border-spacing-1 text-center font-mono">
        <thead>
          <tr>
            <th className="w-8" />
            {DIGITS.map((d) => (
              <th key={d} scope="col" className="text-xs font-semibold text-ink-400">
                {d}
              </th>
            ))}
            <th scope="col" className="w-8 text-[11px] font-semibold text-ink-400">
              개수
            </th>
          </tr>
        </thead>
        <tbody>
          {LETTERS.slice(0, digitCount).map((letter, pos) => {
            const row = pencil[pos] ?? [];
            const count = row.filter(Boolean).length;
            return (
              <tr key={letter}>
                <th scope="row" className="text-sm font-semibold italic text-clay-500">
                  {letter}
                </th>
                {DIGITS.map((d) => {
                  const on = !!row[d];
                  return (
                    <td key={d} className="p-0">
                      <button
                        type="button"
                        onClick={() => togglePencil(pos, d)}
                        aria-pressed={on}
                        aria-label={`${letter} 칸에 ${d} ${on ? "후보 지우기" : "후보로 표시"}`}
                        className={`h-8 w-full min-w-7 rounded-md text-sm font-bold transition active:scale-95 ${
                          on
                            ? "bg-sage-600 text-white hover:bg-sage-500"
                            : "bg-ink-50 text-ink-300 hover:bg-ink-100 dark:bg-ink-800 dark:text-ink-600 dark:hover:bg-ink-700"
                        }`}
                      >
                        {d}
                      </button>
                    </td>
                  );
                })}
                <td className={`text-sm font-bold tabular-nums ${count ? "text-sage-700 dark:text-sage-300" : "text-ink-300"}`}>{count}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
