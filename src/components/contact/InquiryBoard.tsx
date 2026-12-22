"use client";

import { INQUIRY_CATEGORIES, INQUIRY_CATEGORY_LABEL, INQUIRY_STATUS_LABEL, type BoardInquiry, type BoardSort, type BoardVisibility, type InquiryCategory, type InquiryStatus } from "@/lib/inquiry";
import type { BoardFilters } from "@/lib/api";
import { Skeleton } from "../feedback/Skeleton";
import { ErrorPanel } from "../feedback/ErrorPanel";

export type BoardTab = "all" | "mine";

const TABS: { value: BoardTab; label: string }[] = [
  { value: "all", label: "전체 문의" },
  { value: "mine", label: "내 문의" },
];

const VISIBILITY: { value: BoardVisibility; label: string }[] = [
  { value: "all", label: "전체" },
  { value: "public", label: "공개글" },
  { value: "private", label: "🔒 비밀글" },
];
const STATUS: { value: InquiryStatus | "all"; label: string }[] = [
  { value: "all", label: "전체" },
  { value: "open", label: "답변 대기" },
  { value: "answered", label: "답변 완료" },
];
const SORT: { value: BoardSort; label: string }[] = [
  { value: "new", label: "최신순" },
  { value: "old", label: "오래된순" },
];

function Chips<T extends string>({ items, value, onChange }: { items: { value: T; label: string }[]; value: T; onChange: (v: T) => void }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {items.map((it) => (
        <button
          key={it.value}
          type="button"
          onClick={() => onChange(it.value)}
          aria-pressed={value === it.value}
          className={`h-8 rounded-full px-3 text-xs font-semibold transition active:scale-95 ${
            value === it.value ? "bg-sage-600 text-white shadow-sm" : "bg-ink-100 text-ink-600 hover:bg-ink-200 dark:bg-ink-800 dark:text-ink-300"
          }`}
        >
          {it.label}
        </button>
      ))}
    </div>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:gap-3">
      <span className="w-12 shrink-0 text-xs font-bold text-ink-500 dark:text-ink-400">{label}</span>
      {children}
    </div>
  );
}

/** 검색어와 같은 부분을 강조 */
function Highlight({ text, q }: { text: string; q?: string }) {
  if (!q) return <>{text}</>;
  const parts = text.split(new RegExp(`(${q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")})`, "gi"));
  return (
    <>
      {parts.map((p, i) =>
        p.toLowerCase() === q.toLowerCase() ? (
          <mark key={i} className="rounded bg-mustard-200 px-0.5 text-inherit dark:bg-mustard-800/60">
            {p}
          </mark>
        ) : (
          p
        )
      )}
    </>
  );
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleString("ko-KR", { month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit" });
}

function BoardItem({ it, q }: { it: BoardInquiry; q?: string }) {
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
          {it.title && (
            <p className="font-bold text-ink-900 dark:text-ink-50">
              <Highlight text={it.title} q={q} />
            </p>
          )}
          <p className="whitespace-pre-wrap break-words text-sm text-ink-700 dark:text-ink-200">
            <Highlight text={it.message ?? ""} q={q} />
          </p>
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
  search,
  onSearch,
  filters,
  onFilters,
  onReset,
  filtered,
  items,
  error,
  onRetry,
  hasMore,
  loadingMore,
  onMore,
}: {
  tab: BoardTab;
  onTab: (tab: BoardTab) => void;
  search: string;
  onSearch: (q: string) => void;
  filters: Omit<BoardFilters, "mine">;
  onFilters: (patch: Partial<BoardFilters>) => void;
  onReset: () => void;
  filtered: boolean;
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
      {/* 검색 · 필터 · 정렬 */}
      <div className="flex flex-col gap-3 rounded-3xl border border-ink-200 bg-paper p-4 shadow-sm dark:border-ink-800 dark:bg-ink-900">
        <div className="relative">
          <svg viewBox="0 0 24 24" aria-hidden className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 fill-none stroke-ink-400 stroke-2 [stroke-linecap:round]">
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-3.5-3.5" />
          </svg>
          <input
            type="search"
            value={search}
            onChange={(e) => onSearch(e.target.value)}
            maxLength={40}
            placeholder="제목·내용으로 검색"
            aria-label="문의 검색"
            className="h-11 w-full rounded-2xl border border-ink-200 bg-paper pl-10 pr-4 text-sm focus:border-sage-500 focus:outline-none dark:border-ink-700 dark:bg-ink-950"
          />
        </div>
        <Row label="공개">
          <Chips items={VISIBILITY} value={filters.visibility ?? "all"} onChange={(v) => onFilters({ visibility: v })} />
        </Row>
        <Row label="분류">
          <Chips
            items={[{ value: "all" as InquiryCategory | "all", label: "전체" }, ...INQUIRY_CATEGORIES.map((c) => ({ value: c.value as InquiryCategory | "all", label: c.label }))]}
            value={filters.category ?? "all"}
            onChange={(v) => onFilters({ category: v })}
          />
        </Row>
        <Row label="상태">
          <Chips items={STATUS} value={filters.status ?? "all"} onChange={(v) => onFilters({ status: v })} />
        </Row>
        <Row label="정렬">
          <Chips items={SORT} value={filters.sort ?? "new"} onChange={(v) => onFilters({ sort: v })} />
        </Row>
        {filtered && (
          <button type="button" onClick={onReset} className="self-start text-xs font-semibold text-sage-700 hover:underline dark:text-sage-300">
            조건 모두 지우기
          </button>
        )}
        {filters.q && <p className="text-xs text-ink-400">남의 비밀글은 내용으로 검색되지 않아요.</p>}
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
          <p className="p-6 text-center text-sm text-ink-400">
            {filtered ? "조건에 맞는 문의가 없어요." : tab === "mine" ? "올린 문의가 없어요." : "아직 문의가 없어요."}
          </p>
        ) : (
          <ul>
            {items.map((it) => (
              <BoardItem key={it.id} it={it} q={filters.q} />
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
