import type { CellFeedback } from "@/lib/puzzle/types";

export const FEEDBACK_STYLE: Record<CellFeedback, string> = {
  exact: "bg-sage-600 text-white",
  present: "bg-mustard-400 text-white",
  absent: "bg-ink-200 text-ink-500 dark:bg-ink-700 dark:text-ink-300",
};

/** 시도 한 줄: 피드백이 있으면 칸마다 색, 없으면(하드모드) 회색 칸 */
export function FeedbackRow({ guess, feedback }: { guess: number[]; feedback?: CellFeedback[] }) {
  return (
    <div className="flex gap-1.5">
      {guess.map((d, j) => (
        <span
          key={j}
          className={`flex h-10 w-9 items-center justify-center rounded-lg font-mono text-lg font-bold ${
            feedback ? FEEDBACK_STYLE[feedback[j]] : "bg-ink-100 text-ink-600 dark:bg-ink-800 dark:text-ink-300"
          }`}
        >
          {d}
        </span>
      ))}
    </div>
  );
}

export function FeedbackLegend() {
  return (
    <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-500 dark:text-ink-400">
      <span className="flex items-center gap-1.5">
        <span className="h-3.5 w-3.5 rounded bg-sage-600" /> 자리·숫자 맞음
      </span>
      <span className="flex items-center gap-1.5">
        <span className="h-3.5 w-3.5 rounded bg-mustard-400" /> 숫자만 있음
      </span>
      <span className="flex items-center gap-1.5">
        <span className="h-3.5 w-3.5 rounded bg-ink-200 dark:bg-ink-700" /> 없음
      </span>
    </div>
  );
}
