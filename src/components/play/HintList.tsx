"use client";

import { useGameStore } from "@/store/gameStore";

/** 힌트 목록. 눌러서 "이미 활용한 힌트"로 체크해 둘 수 있다. */
export function HintList() {
  const hints = useGameStore((s) => s.hints);
  const checked = useGameStore((s) => s.checkedHints);
  const toggle = useGameStore((s) => s.toggleHintChecked);
  const base = useGameStore((s) => s.baseHintCount);

  return (
    <section className="rounded-3xl border border-slate-200 bg-white p-3.5 shadow-sm sm:p-5 dark:border-slate-800 dark:bg-slate-900">
      <div className="mb-2 sm:mb-3">
        <div className="flex items-baseline justify-between">
          <h2 className="text-base font-bold text-slate-800 dark:text-slate-100">
            힌트 {base}개{hints.length > base && <span className="text-indigo-500"> + 추가 {hints.length - base}개</span>}
          </h2>
          <span className="text-xs text-slate-400">눌러서 체크</span>
        </div>
        <p className="mt-1 text-[11px] leading-relaxed text-slate-500 sm:text-xs dark:text-slate-400">
          답을 추론으로 확정하는 데 <b>꼭 필요한 최소 개수</b>만 드려요.
          <span className="hidden sm:inline"> 하나라도 빠지면 답이 하나로 정해지지 않아요.</span>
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
                      ? "bg-slate-50 text-slate-400 line-through dark:bg-slate-800/50 dark:text-slate-500"
                      : "bg-indigo-50/60 text-slate-800 hover:bg-indigo-50 dark:bg-slate-800 dark:text-slate-100"
                  }`}
              >
                <span
                  className={`mt-px flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold no-underline
                    ${done ? "bg-emerald-500 text-white" : "bg-white text-indigo-600 shadow-sm dark:bg-slate-700 dark:text-indigo-300"}`}
                >
                  {done ? "✓" : i + 1}
                </span>
                <span>
                  {i >= base && (
                    <span className="mr-1.5 rounded-md bg-indigo-100 px-1.5 py-0.5 text-[11px] font-bold text-indigo-600 no-underline dark:bg-indigo-900 dark:text-indigo-300">
                      추가
                    </span>
                  )}
                  {h}
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
