"use client";

import { Icon } from "@/components/icons/Icon";
import { useGameStore } from "@/store/gameStore";
import { withLetters } from "@/lib/puzzle/letters";

/** 힌트 목록. 눌러서 "이미 활용한 힌트"로 체크해 둘 수 있다. */
export function HintList() {
  const hints = useGameStore((s) => s.hints);
  const checked = useGameStore((s) => s.checkedHints);
  const toggle = useGameStore((s) => s.toggleHintChecked);
  const base = useGameStore((s) => s.baseHintCount);
  const digitCount = useGameStore((s) => s.digitCount);

  return (
    <section className="rounded-3xl border border-ink-200 bg-paper p-3.5 shadow-sm sm:p-5 dark:border-ink-800 dark:bg-ink-900">
      <div className="mb-2 sm:mb-3">
        <div className="flex items-baseline justify-between">
          <h2 className="text-base font-bold text-ink-800 dark:text-ink-100">
            힌트 {base}개{hints.length > base && <span className="text-sage-500"> + 추가 {hints.length - base}개</span>}
          </h2>
          <span className="text-xs text-ink-400">눌러서 체크</span>
        </div>
        <p className="mt-1 text-[11px] leading-relaxed text-ink-500 sm:text-xs dark:text-ink-400">
          모든 힌트는 <b>참</b>이에요.
        </p>
      </div>
      <ol className="-mx-1 flex max-h-[20vh] sm:max-h-[40vh] flex-col gap-2 overflow-y-auto px-1 lg:max-h-none lg:overflow-visible">
        {hints.map((h, i) => {
          const done = checked.includes(i);
          return (
            <li key={i}>
              <button
                type="button"
                onClick={() => toggle(i)}
                aria-pressed={done}
                className={`flex w-full items-start gap-3 rounded-2xl px-3 py-2.5 text-left text-[15px] leading-snug transition
                  ${
                    done
                      ? "bg-ink-50 text-ink-400 line-through dark:bg-ink-800/50 dark:text-ink-500"
                      : "bg-sage-50/60 text-ink-800 hover:bg-sage-50 dark:bg-ink-800 dark:text-ink-100"
                  }`}
              >
                <span
                  className={`mt-px flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold no-underline
                    ${done ? "bg-sage-600 text-white" : "bg-paper text-sage-600 shadow-sm dark:bg-ink-700 dark:text-sage-300"}`}
                >
                  {done ? <Icon name="check" className="h-3.5 w-3.5" strokeWidth={3} /> : i + 1}
                </span>
                <span>
                  {i >= base && (
                    <span className="mr-1.5 rounded-md bg-sage-100 px-1.5 py-0.5 text-[11px] font-bold text-sage-600 no-underline dark:bg-sage-900 dark:text-sage-300">
                      추가
                    </span>
                  )}
                  {withLetters(h, digitCount)}
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
