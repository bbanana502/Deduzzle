"use client";

import { Icon } from "@/components/icons/Icon";
import { useEffect, useState } from "react";
import { fetchAdminInquiries, fetchInquiry, updateInquiry, type InquiryCounts } from "@/lib/api";
import { CommentThread } from "../contact/CommentThread";
import { INQUIRY_CATEGORIES, INQUIRY_CATEGORY_LABEL, INQUIRY_REPLY_MAX_LENGTH, INQUIRY_STATUS_LABEL, type AdminInquiry, type InquiryStatus, inquiryTitle, type InquiryComment } from "@/lib/inquiry";
import { useSubmitLock } from "@/lib/hooks/useSubmitLock";
import { Skeleton } from "../feedback/Skeleton";
import { ErrorPanel } from "../feedback/ErrorPanel";

const FILTERS: { value: InquiryStatus | "all"; label: string }[] = [
  { value: "open", label: "답변 대기" },
  { value: "answered", label: "답변 완료" },
  { value: "all", label: "전체" },
];

const STATUS_STYLE: Record<InquiryStatus, string> = {
  open: "bg-clay-100 text-clay-700 dark:bg-clay-950 dark:text-clay-300",
  answered: "bg-sage-100 text-sage-700 dark:bg-sage-900 dark:text-sage-200",
};

/** 문의 자세히 (목록에서 펼침): 내용 + 답변 작성 + 공개글을 비밀글로 돌리기 + 답변 뒤 댓글 (저장 중에는 잠금) */
function InquiryDetail({ item, onChange }: { item: AdminInquiry; onChange: (next: AdminInquiry) => void }) {
  const [reply, setReply] = useState(item.reply ?? "");
  const [error, setError] = useState<string | null>(null);
  const { pending, run } = useSubmitLock();

  const save = (patch: { reply?: string; status?: InquiryStatus; isPrivate?: true }) =>
    run(async () => {
      setError(null);
      try {
        // 저장 응답에는 사진 주소·게임 기록이 없으므로 원래 것을 유지한다
        const next = await updateInquiry(item.id, patch);
        onChange({ ...item, ...next, attachment_urls: item.attachment_urls, game_id: item.game_id });
      } catch (e) {
        setError(e instanceof Error ? e.message : "저장하지 못했어요.");
      }
    });

  const dirty = reply.trim() !== (item.reply ?? "");

  return (
    <div className="flex flex-col gap-3 border-t border-dashed border-ink-200 bg-ink-50/60 p-5 dark:border-ink-800 dark:bg-ink-950/40">
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span className={`rounded-full px-2.5 py-0.5 font-bold ${STATUS_STYLE[item.status]}`}>{INQUIRY_STATUS_LABEL[item.status]}</span>
        <span className="rounded-full bg-ink-100 px-2.5 py-0.5 font-semibold text-ink-600 dark:bg-ink-800 dark:text-ink-300">{INQUIRY_CATEGORY_LABEL[item.category]}</span>
        {item.is_private ? (
          <span className="inline-flex items-center gap-1 rounded-full bg-mustard-100 px-2.5 py-0.5 font-bold text-mustard-800 dark:bg-mustard-800/40 dark:text-mustard-200"><Icon name="lock" className="h-3 w-3" />비밀글</span>
        ) : (
          <span className="rounded-full px-2.5 py-0.5 font-semibold text-ink-500 ring-1 ring-ink-200 dark:text-ink-400 dark:ring-ink-700">공개글</span>
        )}
        <span className="font-semibold text-ink-700 dark:text-ink-200">{item.nickname ?? "이름 없음"}</span>
        {item.email && (
          <a href={`mailto:${item.email}`} className="text-sage-700 hover:underline dark:text-sage-300">
            {item.email}
          </a>
        )}
        <span className="ml-auto text-ink-400">{new Date(item.created_at).toLocaleString("ko-KR")}</span>
      </div>
      <p className="text-base font-bold text-ink-900 dark:text-ink-50">{inquiryTitle(item)}</p>
      <p className="whitespace-pre-wrap break-words text-[15px] leading-relaxed text-ink-800 dark:text-ink-100">{item.message}</p>
      {(item.game_id || item.attachment_urls.length > 0) && (
        <div className="flex flex-wrap items-center gap-2">
          {item.game_id && (
            <a
              href={`/g/${item.game_id}`}
              target="_blank"
              rel="noopener"
              className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-sage-50 px-3 text-sm font-semibold text-sage-700 ring-1 ring-sage-200 hover:bg-sage-100 dark:bg-sage-950/40 dark:text-sage-200 dark:ring-sage-800"
            >
              <Icon name="game" className="h-4 w-4" />게임 기록 보기<Icon name="external" className="h-3.5 w-3.5" />
            </a>
          )}
          {item.attachment_urls.map((url, i) => (
            <a key={url} href={url} target="_blank" rel="noopener" className="block overflow-hidden rounded-xl ring-1 ring-ink-200 dark:ring-ink-700">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={url} alt={`첨부 사진 ${i + 1}`} className="h-20 w-20 object-cover transition hover:scale-105" />
            </a>
          ))}
        </div>
      )}
      <textarea
        value={reply}
        onChange={(e) => setReply(e.target.value)}
        maxLength={INQUIRY_REPLY_MAX_LENGTH}
        rows={3}
        placeholder={item.is_private ? "답변 (작성자에게만 보여요)" : "답변 (공개글이라 게시판에서 누구나 볼 수 있어요)"}
        className="w-full rounded-2xl border border-ink-200 bg-paper p-3 text-sm focus:border-sage-500 focus:outline-none dark:border-ink-700 dark:bg-ink-950"
      />
      {error && <p className="text-sm text-clay-600">{error}</p>}
      <div className="flex flex-wrap justify-end gap-2">
        {!item.is_private && (
          <button
            type="button"
            disabled={pending}
            onClick={() => save({ isPrivate: true })}
            title="개인정보가 적힌 공개글을 게시판에서 가립니다. 작성자는 계속 볼 수 있어요."
            className="mr-auto h-10 rounded-xl px-4 text-sm font-semibold text-ink-500 ring-1 ring-ink-200 hover:bg-ink-50 disabled:opacity-50 dark:ring-ink-700 dark:hover:bg-ink-800"
          >
            <Icon name="lock" className="mr-1 inline h-3.5 w-3.5 align-[-2px]" />비밀글로 돌리기
          </button>
        )}
        <button
          type="button"
          disabled={pending || !dirty}
          onClick={() => save({ reply })}
          className="h-10 rounded-xl bg-sage-600 px-5 text-sm font-bold text-white hover:bg-sage-500 disabled:opacity-50"
        >
          {pending ? "저장 중..." : item.reply ? "답변 수정" : "답변 보내기"}
        </button>
      </div>
      {item.reply && <AdminComments inquiryId={item.id} />}
    </div>
  );
}

/** 답변 뒤에 이어지는 댓글 (관리자로 달기) */
function AdminComments({ inquiryId }: { inquiryId: string }) {
  const [comments, setComments] = useState<InquiryComment[] | null>(null);
  useEffect(() => {
    let alive = true;
    fetchInquiry(inquiryId)
      .then((r) => alive && setComments(r.comments))
      .catch(() => alive && setComments([]));
    return () => {
      alive = false;
    };
  }, [inquiryId]);
  if (comments === null) return <Skeleton className="h-10 rounded-2xl" />;
  return (
    <div className="border-t border-dashed border-ink-200 pt-3 dark:border-ink-700">
      <p className="mb-2 text-xs font-bold text-ink-500">
        댓글 {comments.length > 0 && <span className="text-ink-400">{comments.length}</span>}
      </p>
      <CommentThread inquiryId={inquiryId} comments={comments} canComment asAdmin onChange={setComments} />
    </div>
  );
}

function Seg<T extends string>({ label, value, onChange, items }: { label: string; value: T; onChange: (v: T) => void; items: { value: T; label: string }[] }) {
  return (
    <span className="inline-flex items-center gap-2">
      <span className="text-xs font-bold text-ink-500">{label}</span>
      <span className="inline-flex rounded-full bg-ink-100 p-0.5 dark:bg-ink-800">
        {items.map((it) => (
          <button
            key={it.value}
            type="button"
            onClick={() => onChange(it.value)}
            aria-pressed={value === it.value}
            className={`rounded-full px-3 py-1 text-xs font-semibold transition ${value === it.value ? "bg-paper text-ink-900 shadow-sm dark:bg-ink-900 dark:text-ink-50" : "text-ink-500 hover:text-ink-800"}`}
          >
            {it.label}
          </button>
        ))}
      </span>
    </span>
  );
}

/** 시간순 목록 또는 항목(분류)별 묶음 */
function InquiryList({
  items,
  sort,
  groupBy,
  openId,
  onToggle,
  onChange,
}: {
  items: AdminInquiry[];
  sort: "new" | "old";
  groupBy: "none" | "category";
  openId: string | null;
  onToggle: (id: string) => void;
  onChange: (next: AdminInquiry) => void;
}) {
  const sorted = [...items].sort((x, y) => (sort === "new" ? y.created_at.localeCompare(x.created_at) : x.created_at.localeCompare(y.created_at)));
  const row = (it: AdminInquiry) => <InquiryRow key={it.id} item={it} open={openId === it.id} onToggle={() => onToggle(it.id)} onChange={onChange} />;
  if (groupBy === "none") return <ul>{sorted.map(row)}</ul>;
  return (
    <>
      {INQUIRY_CATEGORIES.map((c) => {
        const group = sorted.filter((it) => it.category === c.value);
        if (!group.length) return null;
        return (
          <section key={c.value} className="border-t border-ink-100 first:border-t-0 dark:border-ink-800">
            <h2 className="flex items-center gap-2 bg-ink-50 px-5 py-2 text-xs font-bold text-ink-600 dark:bg-ink-950/50 dark:text-ink-300">
              {c.label}
              <span className="rounded-full bg-ink-200 px-1.5 tabular-nums dark:bg-ink-700">{group.length}</span>
            </h2>
            <ul>{group.map(row)}</ul>
          </section>
        );
      })}
    </>
  );
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleString("ko-KR", { month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit" });
}

/** 문의 목록 한 줄: 누르면 펼쳐서 내용·답변 */
function InquiryRow({ item, open, onToggle, onChange }: { item: AdminInquiry; open: boolean; onToggle: () => void; onChange: (next: AdminInquiry) => void }) {
  return (
    <li className="border-t border-ink-100 first:border-t-0 dark:border-ink-800">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className={`grid w-full grid-cols-[auto_1fr_auto] items-center gap-3 px-5 py-3.5 text-left transition hover:bg-ink-50 dark:hover:bg-ink-800/60 ${open ? "bg-ink-50 dark:bg-ink-800/60" : ""}`}
      >
        <span className={`w-16 rounded-full px-2 py-0.5 text-center text-[11px] font-bold ${STATUS_STYLE[item.status]}`}>{INQUIRY_STATUS_LABEL[item.status]}</span>
        <span className="min-w-0">
          <span className="block truncate text-[15px] font-semibold text-ink-900 dark:text-ink-50">
            {item.is_private && <Icon name="lock" className="mr-1 inline h-3.5 w-3.5 align-[-2px] text-mustard-700" label="비밀글" />}
            {inquiryTitle(item)}
          </span>
          <span className="mt-0.5 flex flex-wrap gap-x-1.5 text-xs text-ink-400">
            <span>{INQUIRY_CATEGORY_LABEL[item.category]}</span>
            <span aria-hidden>·</span>
            <span>{item.nickname ?? "이름 없음"}</span>
            {item.game_id && <Icon name="game" className="h-3.5 w-3.5" label="게임 기록 첨부" />}
            {item.attachment_urls.length > 0 && <Icon name="camera" className="h-3.5 w-3.5" label="사진 첨부" />}
          </span>
        </span>
        <span className="flex items-center gap-2 text-xs text-ink-400">
          {formatDate(item.created_at)}
          <svg viewBox="0 0 24 24" aria-hidden className={`h-4 w-4 fill-none stroke-current stroke-2 transition ${open ? "rotate-180" : ""}`}>
            <path d="m6 9 6 6 6-6" />
          </svg>
        </span>
      </button>
      {open && <InquiryDetail item={item} onChange={onChange} />}
    </li>
  );
}

/** 문의 목록: 상태별 탭(개수) + 한 줄 목록, 누르면 펼쳐서 답변. 답변해도 목록에서 사라지지 않는다 */
export function InquiryManager() {
  const [status, setStatus] = useState<InquiryStatus | "all">("open");
  const [items, setItems] = useState<AdminInquiry[] | null>(null);
  const [counts, setCounts] = useState<InquiryCounts | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const [sort, setSort] = useState<"new" | "old">("new");
  const [groupBy, setGroupBy] = useState<"none" | "category">("none");
  const [error, setError] = useState<string | null>(null);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    let alive = true;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setItems(null);
    setError(null);
    fetchAdminInquiries(status)
      .then((r) => {
        if (!alive) return;
        setItems(r.inquiries);
        if (r.counts) setCounts(r.counts);
      })
      .catch((e) => alive && setError(e instanceof Error ? e.message : "불러오지 못했어요."));
    return () => {
      alive = false;
    };
  }, [status, tick]);

  // 답변·상태를 바꾸면 그 자리에서 갱신하고, 탭 개수만 다시 센다
  const onChange = (next: AdminInquiry) => {
    setItems((list) => list?.map((x) => (x.id === next.id ? next : x)) ?? null);
    fetchAdminInquiries(status)
      .then((r) => r.counts && setCounts(r.counts))
      .catch(() => {});
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="text-2xl font-bold text-ink-900 dark:text-ink-50">문의 관리</h1>
        <p className="text-xs text-ink-400">줄을 누르면 내용과 답변 칸이 열려요</p>
      </div>
      <div className="flex flex-wrap gap-2" role="tablist">
        {FILTERS.map((f) => (
          <button
            key={f.value}
            type="button"
            role="tab"
            onClick={() => {
              setStatus(f.value);
              setOpenId(null);
            }}
            aria-selected={status === f.value}
            className={`inline-flex h-10 items-center gap-1.5 rounded-full px-4 text-sm font-semibold transition ${
              status === f.value ? "bg-sage-600 text-white shadow-sm" : "bg-ink-100 text-ink-600 hover:bg-ink-200 dark:bg-ink-800 dark:text-ink-300"
            }`}
          >
            {f.label}
            {counts && (
              <span className={`rounded-full px-1.5 text-xs tabular-nums ${status === f.value ? "bg-white/25" : f.value === "open" && counts.open > 0 ? "bg-clay-500 text-white" : "bg-ink-200 dark:bg-ink-700"}`}>
                {counts[f.value]}
              </span>
            )}
          </button>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
        <Seg label="정렬" value={sort} onChange={setSort} items={[{ value: "new", label: "최신순" }, { value: "old", label: "오래된순" }]} />
        <Seg label="묶기" value={groupBy} onChange={setGroupBy} items={[{ value: "none", label: "시간순 목록" }, { value: "category", label: "항목별" }]} />
      </div>
      <div className="overflow-hidden rounded-3xl border border-ink-200 bg-paper shadow-sm dark:border-ink-800 dark:bg-ink-900">
        {error ? (
          <ErrorPanel message={error} onRetry={() => setTick((t) => t + 1)} />
        ) : items === null ? (
          <div role="status" aria-busy="true" aria-label="문의 불러오는 중" className="flex flex-col gap-3 p-5">
            {Array.from({ length: 5 }, (_, i) => (
              <Skeleton key={i} className="h-11 rounded-2xl" />
            ))}
          </div>
        ) : items.length === 0 ? (
          <p className="p-8 text-center text-sm text-ink-400">{status === "open" ? "답변을 기다리는 문의가 없어요. 모두 처리했어요!" : "문의가 없어요."}</p>
        ) : (
          <InquiryList items={items} sort={sort} groupBy={groupBy} openId={openId} onToggle={(id) => setOpenId((cur) => (cur === id ? null : id))} onChange={onChange} />
        )}
      </div>
    </div>
  );
}
