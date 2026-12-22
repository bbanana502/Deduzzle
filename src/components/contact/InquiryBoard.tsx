"use client";

import { Icon } from "@/components/icons/Icon";
import { useState } from "react";
import { INQUIRY_CATEGORIES, INQUIRY_CATEGORY_LABEL, INQUIRY_STATUS_LABEL, type BoardInquiry, type BoardSort, type BoardVisibility, type InquiryCategory, type InquiryStatus } from "@/lib/inquiry";
import { editInquiry, type BoardFilters } from "@/lib/api";
import { InquiryEditForm } from "./InquiryEditForm";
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
  { value: "private", label: "비밀글" },
];
const STATUS: { value: InquiryStatus | "all"; label: string }[] = [
  { value: "all", label: "전체" },
  { value: "open", label: "답변 대기" },
  { value: "answered", label: "답변 완료" },
  { value: "closed", label: "해결됨" },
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

function BoardItem({ it, q, onChange }: { it: BoardInquiry; q?: string; onChange: (next: BoardInquiry) => void }) {
  const hidden = it.message === null;
  const answered = it.status === "answered";
  const closed = it.status === "closed";
  const [editing, setEditing] = useState(false);
  const long = (it.message?.length ?? 0) > 160 || (it.message?.split("\n").length ?? 0) > 3;
  const [open, setOpen] = useState(false);

  return (
    <li className="border-t border-ink-100 first:border-t-0 dark:border-ink-800">
      <article className={`flex flex-col gap-2.5 px-5 py-4 sm:px-6 ${it.mine ? "bg-mustard-50/40 dark:bg-mustard-950/10" : ""}`}>
        {/* 제목 + 답변 상태 */}
        <div className="flex items-start gap-3">
          <h3 className={`min-w-0 flex-1 text-[15px] font-bold leading-snug ${hidden ? "text-ink-400" : "text-ink-900 dark:text-ink-50"}`}>
            {hidden ? "비밀글이에요" : <Highlight text={it.title ?? ""} q={q} />}
          </h3>
          <span
            className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold ${
              closed
                ? "bg-sage-800 text-white"
                : answered
                  ? "bg-sage-600 text-white"
                  : "bg-ink-100 text-ink-500 dark:bg-ink-800 dark:text-ink-400"
            }`}
          >
            {(answered || closed) && <Icon name="check" className="mr-0.5 inline h-3 w-3 align-[-1px]" strokeWidth={3} />}
            {INQUIRY_STATUS_LABEL[it.status]}
          </span>
        </div>

        {/* 분류 · 작성자 · 날짜 */}
        <div className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs text-ink-400">
          <span className="font-semibold text-ink-500 dark:text-ink-300">{INQUIRY_CATEGORY_LABEL[it.category]}</span>
          {!hidden && it.nickname && (
            <>
              <span aria-hidden>·</span>
              <span>{it.nickname}</span>
            </>
          )}
          <span aria-hidden>·</span>
          <time dateTime={it.created_at}>{formatDate(it.created_at)}</time>
          {it.is_private && <span className="ml-1 inline-flex items-center gap-1 rounded-md bg-mustard-100 px-1.5 py-0.5 font-bold text-mustard-800 dark:bg-mustard-800/40 dark:text-mustard-200"><Icon name="lock" className="h-3 w-3" />비밀글</span>}
          {it.mine && <span className="rounded-md bg-mustard-200 px-1.5 py-0.5 font-bold text-mustard-800">내 글</span>}
        </div>

        {hidden ? (
          <p className="text-sm text-ink-400">작성자와 관리자만 내용을 볼 수 있어요.</p>
        ) : editing ? (
          <InquiryEditForm
            item={it}
            onCancel={() => setEditing(false)}
            onSave={async (patch) => {
              const next = await editInquiry(it.id, patch);
              onChange(next);
              setEditing(false);
            }}
          />
        ) : (
          <>
            <p className={`whitespace-pre-wrap break-words text-sm leading-relaxed text-ink-700 dark:text-ink-200 ${long && !open ? "line-clamp-3" : ""}`}>
              <Highlight text={it.message ?? ""} q={q} />
            </p>
            {long && (
              <button type="button" onClick={() => setOpen((v) => !v)} className="self-start text-xs font-semibold text-ink-500 hover:text-ink-800 hover:underline">
                {open ? "접기" : "더 보기"}
              </button>
            )}
            {it.game_id && (
              <a
                href={`/g/${it.game_id}`}
                className="inline-flex w-fit items-center gap-1.5 rounded-xl bg-sage-50 px-3 py-1.5 text-xs font-semibold text-sage-700 ring-1 ring-sage-200 transition hover:bg-sage-100 dark:bg-sage-950/40 dark:text-sage-200 dark:ring-sage-800"
              >
                <Icon name="game" className="h-4 w-4" />
                함께 보낸 게임 기록 보기
                <Icon name="arrowRight" className="h-3.5 w-3.5" />
              </a>
            )}
            {it.reply && (
              <div className="mt-1 rounded-2xl border-l-4 border-sage-500 bg-sage-50 px-4 py-3 text-sm dark:bg-sage-950/40">
                <p className="mb-1 flex items-center gap-2 text-xs font-bold text-sage-700 dark:text-sage-300">
                  관리자 답변
                  {it.replied_at && <span className="font-normal text-ink-400">{formatDate(it.replied_at)}</span>}
                </p>
                <p className="whitespace-pre-wrap break-words leading-relaxed text-ink-800 dark:text-ink-100">{it.reply}</p>
              </div>
            )}
            {it.mine &&
              (closed ? (
                <p className="text-xs text-ink-400">해결된 문의라 더 이상 고칠 수 없어요.</p>
              ) : (
                <button type="button" onClick={() => setEditing(true)} className="self-end rounded-full px-3 py-1.5 text-xs font-semibold text-ink-500 ring-1 ring-ink-200 hover:bg-ink-50 dark:ring-ink-700 dark:hover:bg-ink-800">
                  <Icon name="edit" className="mr-1 inline h-3.5 w-3.5 align-[-2px]" />
                  수정
                </button>
              ))}
          </>
        )}
      </article>
    </li>
  );
}

/** 문의 게시판: 공개글은 누구나, 비밀글은 작성자에게만 내용이 보인다 (서버가 지워서 보냄) */
export function InquiryBoard({
  tab,
  onTab,
  unread = 0,
  search,
  onSearch,
  filters,
  onFilters,
  onReset,
  filtered,
  items,
  onItemChange,
  error,
  onRetry,
  hasMore,
  loadingMore,
  onMore,
}: {
  tab: BoardTab;
  onTab: (tab: BoardTab) => void;
  /** 내 문의에 새로 달린 답변 수 */
  unread?: number;
  search: string;
  onSearch: (q: string) => void;
  filters: Omit<BoardFilters, "mine">;
  onFilters: (patch: Partial<BoardFilters>) => void;
  onReset: () => void;
  filtered: boolean;
  items: BoardInquiry[] | null;
  /** 내 글을 고친 뒤 목록에 반영 */
  onItemChange: (next: BoardInquiry) => void;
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
              {t.value === "mine" && unread > 0 && (
                <span className="ml-1.5 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-clay-500 px-1.5 text-[11px] font-bold text-white" aria-label={`새 답변 ${unread}개`}>
                  {unread}
                </span>
              )}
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
              <BoardItem key={it.id} it={it} q={filters.q} onChange={onItemChange} />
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
