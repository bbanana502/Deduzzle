import type { CellFeedback } from "@/lib/puzzle/types";

export const FEEDBACK_STYLE: Record<CellFeedback, string> = {
  exact: "bg-emerald-500 text-white",
  present: "bg-amber-400 text-white",
  absent: "bg-slate-200 text-slate-500 dark:bg-slate-700 dark:text-slate-300",
};

/** 시도 한 줄: 피드백이 있으면 칸마다 색, 없으면(하드모드) 회색 칸 */
export function FeedbackRow({ guess, feedback }: { guess: number[]; feedback?: CellFeedback[] }) {
  return (
    <div className="flex gap-1.5">
      {guess.map((d, j) => (
        <span
          key={j}
          className={`flex h-10 w-9 items-center justify-center rounded-lg font-mono text-lg font-bold ${
            feedback ? FEEDBACK_STYLE[feedback[j]] : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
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
    <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
      <span className="flex items-center gap-1.5">
        <span className="h-3.5 w-3.5 rounded bg-emerald-500" /> 자리·숫자 맞음
      </span>
      <span className="flex items-center gap-1.5">
        <span className="h-3.5 w-3.5 rounded bg-amber-400" /> 숫자만 있음
      </span>
      <span className="flex items-center gap-1.5">
        <span className="h-3.5 w-3.5 rounded bg-slate-200 dark:bg-slate-700" /> 없음
      </span>
    </div>
  );
}
