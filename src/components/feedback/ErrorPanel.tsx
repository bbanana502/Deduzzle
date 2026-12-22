"use client";

/** 화면 일부(랭킹 표, 프로필 등)를 못 불러왔을 때: 이유 + 다시 시도 버튼 */
export function ErrorPanel({ message, onRetry, compact = false }: { message: string; onRetry?: () => void; compact?: boolean }) {
  return (
    <div role="alert" className={`flex flex-col items-center gap-3 text-center ${compact ? "py-2" : "p-6"}`}>
      <p className="whitespace-pre-line text-sm text-clay-600 dark:text-clay-400">{message}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="h-10 rounded-full bg-paper px-5 text-sm font-semibold text-ink-700 ring-1 ring-ink-200 transition hover:bg-ink-50 active:scale-95 dark:bg-ink-900 dark:text-ink-200 dark:ring-ink-700"
        >
          다시 시도
        </button>
      )}
    </div>
  );
}
