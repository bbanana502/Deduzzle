"use client";

import { useEffect, useState } from "react";
import { fetchAdminInquiries, updateInquiry } from "@/lib/api";
import { INQUIRY_CATEGORY_LABEL, INQUIRY_REPLY_MAX_LENGTH, INQUIRY_STATUS_LABEL, type AdminInquiry, type InquiryStatus, inquiryTitle } from "@/lib/inquiry";
import { useSubmitLock } from "@/lib/hooks/useSubmitLock";
import { Skeleton } from "../feedback/Skeleton";
import { ErrorPanel } from "../feedback/ErrorPanel";

const FILTERS: { value: InquiryStatus | "all"; label: string }[] = [
  { value: "open", label: "답변 대기" },
  { value: "answered", label: "답변 완료" },
  { value: "closed", label: "해결됨" },
  { value: "all", label: "전체" },
];

const STATUS_STYLE: Record<InquiryStatus, string> = {
  open: "bg-clay-100 text-clay-700 dark:bg-clay-950 dark:text-clay-300",
  answered: "bg-sage-100 text-sage-700 dark:bg-sage-900 dark:text-sage-200",
  closed: "bg-ink-100 text-ink-500 dark:bg-ink-800 dark:text-ink-400",
};

/** 문의 하나: 내용 + 답변 작성 + 상태 바꾸기 + 공개글을 비밀글로 돌리기 (저장 중에는 잠금) */
function InquiryItem({ item, onChange }: { item: AdminInquiry; onChange: (next: AdminInquiry) => void }) {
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
    <li className="flex flex-col gap-3 border-t border-ink-100 p-5 first:border-t-0 dark:border-ink-800">
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span className={`rounded-full px-2.5 py-0.5 font-bold ${STATUS_STYLE[item.status]}`}>{INQUIRY_STATUS_LABEL[item.status]}</span>
        <span className="rounded-full bg-ink-100 px-2.5 py-0.5 font-semibold text-ink-600 dark:bg-ink-800 dark:text-ink-300">{INQUIRY_CATEGORY_LABEL[item.category]}</span>
        {item.is_private ? (
          <span className="rounded-full bg-mustard-100 px-2.5 py-0.5 font-bold text-mustard-800 dark:bg-mustard-800/40 dark:text-mustard-200">🔒 비밀글</span>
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
              🎮 게임 기록 보기 ↗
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
            🔒 비밀글로 돌리기
          </button>
        )}
        {item.status !== "closed" ? (
          <button type="button" disabled={pending} onClick={() => save({ status: "closed" })} title="해결로 표시합니다. 작성자는 더 이상 글을 고칠 수 없어요." className="h-10 rounded-xl bg-sage-600 px-4 text-sm font-semibold text-white hover:bg-sage-500 disabled:opacity-50">
            ✓ 해결 (수정 잠금)
          </button>
        ) : (
          <button type="button" disabled={pending} onClick={() => save({ status: item.reply ? "answered" : "open" })} className="h-10 rounded-xl px-4 text-sm font-semibold text-ink-500 ring-1 ring-ink-200 hover:bg-ink-50 disabled:opacity-50 dark:ring-ink-700 dark:hover:bg-ink-800">
            다시 열기 (수정 허용)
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
    </li>
  );
}

export function InquiryManager() {
  const [status, setStatus] = useState<InquiryStatus | "all">("open");
  const [items, setItems] = useState<AdminInquiry[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    let alive = true;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setItems(null);
    setError(null);
    fetchAdminInquiries(status)
      .then((r) => alive && setItems(r))
      .catch((e) => alive && setError(e instanceof Error ? e.message : "불러오지 못했어요."));
    return () => {
      alive = false;
    };
  }, [status, tick]);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <button
            key={f.value}
            type="button"
            onClick={() => setStatus(f.value)}
            aria-pressed={status === f.value}
            className={`h-10 rounded-full px-4 text-sm font-semibold transition ${
              status === f.value ? "bg-sage-600 text-white shadow-sm" : "bg-ink-100 text-ink-600 hover:bg-ink-200 dark:bg-ink-800 dark:text-ink-300"
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>
      <div className="overflow-hidden rounded-3xl border border-ink-200 bg-paper shadow-sm dark:border-ink-800 dark:bg-ink-900">
        {error ? (
          <ErrorPanel message={error} onRetry={() => setTick((t) => t + 1)} />
        ) : items === null ? (
          <div role="status" aria-busy="true" aria-label="문의 불러오는 중" className="flex flex-col gap-4 p-5">
            {Array.from({ length: 3 }, (_, i) => (
              <div key={i} className="flex flex-col gap-2">
                <Skeleton className="h-4 w-48" />
                <Skeleton className="h-12" />
                <Skeleton className="h-20 rounded-2xl" />
              </div>
            ))}
          </div>
        ) : items.length === 0 ? (
          <p className="p-8 text-center text-sm text-ink-400">문의가 없어요.</p>
        ) : (
          <ul>
            {items.map((it) => (
              <InquiryItem
                key={it.id}
                item={it}
                // 필터와 상태가 달라지면(예: 대기 목록에서 답변 완료) 목록에서 뺀다
                onChange={(next) => setItems((list) => list?.flatMap((x) => (x.id !== next.id ? [x] : status === "all" || next.status === status ? [next] : [])) ?? null)}
              />
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
