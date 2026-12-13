"use client";

import { INQUIRY_CATEGORY_LABEL, INQUIRY_STATUS_LABEL, type Inquiry } from "@/lib/inquiry";
import { Skeleton } from "../feedback/Skeleton";
import { ErrorPanel } from "../feedback/ErrorPanel";

/** 내가 보낸 문의와 답변 */
export function MyInquiries({ items, error, onRetry }: { items: Inquiry[] | null; error: string | null; onRetry: () => void }) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-lg font-bold text-ink-800 dark:text-ink-100">내 문의 내역</h2>
      <div className="overflow-hidden rounded-3xl border border-ink-200 bg-paper shadow-sm dark:border-ink-800 dark:bg-ink-900">
        {error ? (
          <ErrorPanel message={error} onRetry={onRetry} />
        ) : items === null ? (
          <div role="status" aria-busy="true" aria-label="문의 내역 불러오는 중" className="flex flex-col gap-3 p-5">
            <Skeleton className="h-4 w-40" />
            <Skeleton className="h-10" />
          </div>
        ) : items.length === 0 ? (
          <p className="p-6 text-center text-sm text-ink-400">보낸 문의가 없어요.</p>
        ) : (
          <ul>
            {items.map((it) => (
              <li key={it.id} className="flex flex-col gap-2 border-t border-ink-100 p-5 first:border-t-0 dark:border-ink-800">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className={`rounded-full px-2.5 py-0.5 font-bold ${it.status === "answered" ? "bg-sage-100 text-sage-700 dark:bg-sage-900 dark:text-sage-200" : "bg-ink-100 text-ink-500 dark:bg-ink-800 dark:text-ink-400"}`}>
                    {INQUIRY_STATUS_LABEL[it.status]}
                  </span>
                  <span className="font-semibold text-ink-600 dark:text-ink-300">{INQUIRY_CATEGORY_LABEL[it.category]}</span>
                  <span className="ml-auto text-ink-400">{new Date(it.created_at).toLocaleString("ko-KR", { month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit" })}</span>
                </div>
                <p className="whitespace-pre-wrap break-words text-sm text-ink-700 dark:text-ink-200">{it.message}</p>
                {it.reply && (
                  <div className="rounded-2xl bg-sage-50 p-4 text-sm dark:bg-sage-950/50">
                    <p className="mb-1 text-xs font-bold text-sage-700 dark:text-sage-300">답변</p>
                    <p className="whitespace-pre-wrap break-words text-ink-800 dark:text-ink-100">{it.reply}</p>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
