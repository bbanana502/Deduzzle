"use client";

import { INQUIRY_CATEGORY_LABEL, INQUIRY_STATUS_LABEL, type BoardInquiry } from "@/lib/inquiry";
import { Skeleton } from "../feedback/Skeleton";
import { ErrorPanel } from "../feedback/ErrorPanel";

export type BoardTab = "all" | "mine";

const TABS: { value: BoardTab; label: string }[] = [
  { value: "all", label: "전체 문의" },
  { value: "mine", label: "내 문의" },
];

function formatDate(iso: string) {
  return new Date(iso).toLocaleString("ko-KR", { month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit" });
}

function BoardItem({ it }: { it: BoardInquiry }) {
  const hidden = it.message === null;
  return (
    <li className="flex flex-col gap-2 border-t border-ink-100 p-5 first:border-t-0 dark:border-ink-800">
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span
          className={`rounded-full px-2.5 py-0.5 font-bold ${
            it.status === "answered" ? "bg-sage-100 text-sage-700 dark:bg-sage-900 dark:text-sage-200" : "bg-ink-100 text-ink-500 dark:bg-ink-800 dark:text-ink-400"
          }`}
        >
          {INQUIRY_STATUS_LABEL[it.status]}
        </span>
        <span className="font-semibold text-ink-600 dark:text-ink-300">{INQUIRY_CATEGORY_LABEL[it.category]}</span>
        {it.is_private && <span className="rounded-full bg-mustard-100 px-2 py-0.5 font-bold text-mustard-800 dark:bg-mustard-800/40 dark:text-mustard-200">🔒 비밀글</span>}
        {it.mine && <span className="rounded-md bg-mustard-200 px-1.5 py-0.5 font-bold text-mustard-800">내 글</span>}
        {!hidden && it.nickname && <span className="text-ink-500 dark:text-ink-400">{it.nickname}</span>}
        <span className="ml-auto text-ink-400">{formatDate(it.created_at)}</span>
      </div>
      {hidden ? (
        <p className="text-sm text-ink-400">비밀글이에요. 작성자와 관리자만 볼 수 있어요.</p>
      ) : (
        <>
          <p className="whitespace-pre-wrap break-words text-sm text-ink-700 dark:text-ink-200">{it.message}</p>
          {(it.game_id || it.attachment_count > 0) && (
            <div className="flex flex-wrap gap-2 text-xs">
              {it.game_id && (
                <a href={`/g/${it.game_id}`} className="rounded-full bg-sage-50 px-2.5 py-1 font-semibold text-sage-700 ring-1 ring-sage-200 hover:bg-sage-100 dark:bg-sage-950/40 dark:text-sage-200 dark:ring-sage-800">
                  🎮 게임 기록 보기
                </a>
              )}
              {it.attachment_count > 0 && <span className="rounded-full bg-ink-100 px-2.5 py-1 font-semibold text-ink-500 dark:bg-ink-800">📷 사진 {it.attachment_count}장 (관리자만 봐요)</span>}
            </div>
          )}
          {it.reply && (
            <div className="rounded-2xl bg-sage-50 p-4 text-sm dark:bg-sage-950/50">
              <p className="mb-1 text-xs font-bold text-sage-700 dark:text-sage-300">답변</p>
              <p className="whitespace-pre-wrap break-words text-ink-800 dark:text-ink-100">{it.reply}</p>
            </div>
          )}
        </>
      )}
    </li>
  );
}

/** 문의 게시판: 공개글은 누구나, 비밀글은 작성자에게만 내용이 보인다 (서버가 지워서 보냄) */
export function InquiryBoard({
  tab,
  onTab,
  items,
  error,
  onRetry,
  hasMore,
  loadingMore,
  onMore,
}: {
  tab: BoardTab;
  onTab: (tab: BoardTab) => void;
  items: BoardInquiry[] | null;
  error: string | null;
  onRetry: () => void;
  hasMore: boolean;
  loadingMore: boolean;
  onMore: () => void;
}) {
  return (
    <section className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-bold text-ink-800 dark:text-ink-100">문의 게시판</h2>
        <div className="flex gap-1 rounded-full bg-ink-100 p-1 dark:bg-ink-800">
          {TABS.map((t) => (
            <button
              key={t.value}
              type="button"
              onClick={() => onTab(t.value)}
              aria-pressed={tab === t.value}
              className={`rounded-full px-4 py-1.5 text-sm font-semibold transition ${
                tab === t.value ? "bg-paper text-ink-900 shadow-sm dark:bg-ink-900 dark:text-ink-50" : "text-ink-500 hover:text-ink-800 dark:text-ink-400"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>
      <div className="overflow-hidden rounded-3xl border border-ink-200 bg-paper shadow-sm dark:border-ink-800 dark:bg-ink-900">
        {error ? (
          <ErrorPanel message={error} onRetry={onRetry} />
        ) : items === null ? (
          <div role="status" aria-busy="true" aria-label="문의 게시판 불러오는 중" className="flex flex-col gap-4 p-5">
            {Array.from({ length: 3 }, (_, i) => (
              <div key={i} className="flex flex-col gap-2">
                <Skeleton className="h-4 w-40" />
                <Skeleton className="h-10" />
              </div>
            ))}
          </div>
        ) : items.length === 0 ? (
          <p className="p-6 text-center text-sm text-ink-400">{tab === "mine" ? "올린 문의가 없어요." : "아직 문의가 없어요."}</p>
        ) : (
          <ul>
            {items.map((it) => (
              <BoardItem key={it.id} it={it} />
            ))}
          </ul>
        )}
      </div>
      {hasMore && !error && items && (
        <button
          type="button"
          onClick={onMore}
          disabled={loadingMore}
          className="h-11 self-center rounded-full px-6 text-sm font-semibold text-ink-600 ring-1 ring-ink-200 transition hover:bg-ink-50 disabled:opacity-60 dark:text-ink-300 dark:ring-ink-700 dark:hover:bg-ink-800"
        >
          {loadingMore ? "불러오는 중..." : "더 보기"}
        </button>
      )}
    </section>
  );
}
