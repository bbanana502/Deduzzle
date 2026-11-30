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
      <div className="rounded-3xl bg-gradient-to-br from-sage-500 to-sage-700 p-7 text-center text-white shadow-sm">
        <p className="text-base font-semibold opacity-90">정답이에요!</p>
        <p className="mt-1 font-mono text-6xl font-bold">{score}</p>
        <p className="mt-2 text-sm opacity-90">
          힌트 {hints.length}개 · {tries}번 만에
        </p>
      </div>

      <section className="rounded-3xl border border-ink-200 bg-paper p-5 shadow-sm dark:border-ink-800 dark:bg-ink-900">
        <h2 className="mb-1 text-base font-bold text-ink-800 dark:text-ink-100">복기</h2>
        <p className="mb-4 text-sm text-ink-500 dark:text-ink-400">어디서 추리가 어긋났는지 칸별로 확인해 보세요.</p>
        <ol className="flex flex-col gap-2">
          {review?.map((r, i) => (
            <li key={i} className="flex items-center gap-3">
              <span className="w-5 text-right text-xs text-ink-400">{i + 1}</span>
              <FeedbackRow guess={r.guess} feedback={r.feedback} />
              {r.isCorrect && <span className="text-sm font-semibold text-sage-600 dark:text-sage-400">정답</span>}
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
        className="h-16 rounded-2xl bg-sage-600 text-xl font-bold text-white shadow-sm transition hover:bg-sage-500 active:scale-[0.99]"
      >
        새 게임
      </button>
    </div>
  );
}
