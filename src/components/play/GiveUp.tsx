"use client";

import { useState } from "react";
import { Icon } from "../icons/Icon";

/** [포기하고 정답 보기] → 한 번 더 묻고 → 포기 (점수 없음) */
export function GiveUpButton({ onConfirm, busy = false }: { onConfirm: () => void; busy?: boolean }) {
  const [asking, setAsking] = useState(false);
  if (asking)
    return (
      <div role="alertdialog" aria-label="포기 확인" className="pop flex flex-col items-center gap-2.5 rounded-2xl bg-clay-50 px-4 py-3 text-center dark:bg-clay-950/40">
        <p className="text-sm font-semibold text-clay-700 dark:text-clay-200">포기하면 점수 없이 바로 정답을 보여줘요.</p>
        <div className="flex gap-2">
          <button type="button" onClick={() => setAsking(false)} className="h-10 rounded-full px-4 text-sm font-semibold text-ink-600 ring-1 ring-ink-200 hover:bg-paper dark:text-ink-300 dark:ring-ink-700">
            계속 풀기
          </button>
          <button type="button" disabled={busy} onClick={onConfirm} className="h-10 rounded-full bg-clay-600 px-4 text-sm font-semibold text-white hover:bg-clay-500 disabled:opacity-60">
            {busy ? "여는 중..." : "포기하고 정답 보기"}
          </button>
        </div>
      </div>
    );
  return (
    <button
      type="button"
      onClick={() => setAsking(true)}
      className="inline-flex h-10 items-center justify-center gap-1.5 self-center rounded-full px-3.5 text-sm font-semibold text-ink-500 ring-1 ring-ink-200 transition hover:bg-ink-50 hover:text-clay-600 dark:text-ink-400 dark:ring-ink-700 dark:hover:bg-ink-800"
    >
      <Icon name="flag" className="h-4 w-4" />
      포기하고 정답 보기
    </button>
  );
}

/** 포기한 뒤: 정답 칸 + 다음 행동 */
export function GaveUpPanel({ answer, onNew, newLabel = "새 게임" }: { answer: number[]; onNew: () => void; newLabel?: string }) {
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-ink-950/40 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-label="정답">
      <div className="pop flex w-full max-w-sm flex-col items-center gap-5 rounded-3xl bg-paper p-7 text-center shadow-xl dark:bg-ink-900">
        <div>
          <p className="text-sm font-semibold text-ink-500">포기했어요 · 점수 없음</p>
          <h2 className="mt-1 text-2xl font-bold text-ink-900 dark:text-ink-50">정답은</h2>
        </div>
        <div className="flex gap-2">
          {answer.map((d, i) => (
            <span key={i} style={{ ["--d" as string]: `${i * 70}ms` }} className="fade-up flex h-14 w-12 items-center justify-center rounded-xl bg-sage-50 font-mono text-3xl font-bold text-sage-800 ring-2 ring-sage-300 dark:bg-sage-950/50 dark:text-sage-200 dark:ring-sage-700">
              {d}
            </span>
          ))}
        </div>
        <button type="button" onClick={onNew} className="h-14 w-full rounded-2xl bg-sage-600 text-lg font-bold text-white hover:bg-sage-500 active:scale-[0.99]">
          {newLabel}
        </button>
      </div>
    </div>
  );
}
