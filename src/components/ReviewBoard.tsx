"use client";

import { useGameStore } from "@/store/gameStore";
import { FeedbackLegend, FeedbackRow } from "./play/FeedbackRow";

export function ReviewBoard() {
  const score = useGameStore((s) => s.score);
  const review = useGameStore((s) => s.review);
  const hints = useGameStore((s) => s.hints);
  const reset = useGameStore((s) => s.reset);

  const tries = review?.length ?? 0;

  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-5">
      <div className="rounded-3xl bg-gradient-to-br from-indigo-500 to-violet-500 p-7 text-center text-white shadow-sm">
        <p className="text-base font-semibold opacity-90">정답이에요!</p>
        <p className="mt-1 font-mono text-6xl font-bold">{score}</p>
        <p className="mt-2 text-sm opacity-90">
          힌트 {hints.length}개 · {tries}번 만에
        </p>
      </div>

      <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <h2 className="mb-1 text-base font-bold text-slate-800 dark:text-slate-100">복기</h2>
        <p className="mb-4 text-sm text-slate-500 dark:text-slate-400">어디서 추리가 어긋났는지 칸별로 확인해 보세요.</p>
        <ol className="flex flex-col gap-2">
          {review?.map((r, i) => (
            <li key={i} className="flex items-center gap-3">
              <span className="w-5 text-right text-xs text-slate-400">{i + 1}</span>
              <FeedbackRow guess={r.guess} feedback={r.feedback} />
              {r.isCorrect && <span className="text-sm font-semibold text-emerald-600 dark:text-emerald-400">정답</span>}
            </li>
          ))}
        </ol>
        <div className="mt-4">
          <FeedbackLegend />
        </div>
      </section>

      <button
        type="button"
        onClick={reset}
        className="h-16 rounded-2xl bg-indigo-600 text-xl font-bold text-white shadow-sm transition hover:bg-indigo-500 active:scale-[0.99]"
      >
        새 게임
      </button>
    </div>
  );
}
