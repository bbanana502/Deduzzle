"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { editInquiry, fetchInquiry, type InquiryDetail } from "@/lib/api";
import { INQUIRY_CATEGORY_LABEL, INQUIRY_STATUS_LABEL } from "@/lib/inquiry";
import { markRepliesSeen, rememberAsked } from "@/lib/useUnreadReplies";
import { Icon } from "../icons/Icon";
import { Skeleton } from "../feedback/Skeleton";
import { ErrorPanel } from "../feedback/ErrorPanel";
import { CommentThread } from "./CommentThread";
import { InquiryEditForm } from "./InquiryEditForm";

const card = "rounded-3xl border border-ink-200 bg-paper p-6 shadow-sm sm:p-8 dark:border-ink-800 dark:bg-ink-900";

function when(iso: string) {
  return new Date(iso).toLocaleString("ko-KR", { year: "numeric", month: "long", day: "numeric", hour: "2-digit", minute: "2-digit" });
}

/** 문의 상세: 내용 → 관리자 답변 → 댓글. 답변 전에는 작성자가 고칠 수 있다 */
export function InquiryDetailView({ id }: { id: string }) {
  const [d, setD] = useState<InquiryDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    let alive = true;
    fetchInquiry(id)
      .then((r) => {
        if (!alive) return;
        setD(r);
        // 내 문의를 봤으면 새 답변·댓글 알림을 지운다
        if (r.inquiry.mine) {
          rememberAsked();
          markRepliesSeen();
        }
      })
      .catch((e) => alive && setError(e instanceof Error ? e.message : "문의를 불러오지 못했어요."));
    return () => {
      alive = false;
    };
  }, [id, tick]);

  const back = (
    <Link href="/contact" className="inline-flex w-fit items-center gap-1 text-sm font-semibold text-ink-500 hover:text-ink-800">
      <Icon name="arrowRight" className="h-4 w-4 rotate-180" />
      문의 게시판
    </Link>
  );

  if (error)
    return (
      <div className="flex flex-col gap-4">
        {back}
        <div className={card}>
          <ErrorPanel message={error} onRetry={() => setTick((t) => t + 1)} />
        </div>
      </div>
    );
  if (!d)
    return (
      <div className="flex flex-col gap-4">
        {back}
        <div className={`${card} flex flex-col gap-3`} role="status" aria-busy="true">
          <Skeleton className="h-5 w-40" />
          <Skeleton className="h-7 w-2/3" />
          <Skeleton className="h-24" />
        </div>
      </div>
    );

  const it = d.inquiry;
  const hidden = it.message === null;
  const answered = it.status === "answered";

  return (
    <div className="flex flex-col gap-4">
      {back}
      <article className={`${card} flex flex-col gap-5`}>
        <header className="flex flex-col gap-2">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-bold ${answered ? "bg-sage-600 text-white" : "bg-ink-100 text-ink-500 dark:bg-ink-800"}`}>
              {answered && <Icon name="check" className="h-3 w-3" strokeWidth={3} />}
              {INQUIRY_STATUS_LABEL[it.status]}
            </span>
            <span className="font-semibold text-ink-500">{INQUIRY_CATEGORY_LABEL[it.category]}</span>
            {it.is_private && (
              <span className="inline-flex items-center gap-1 rounded-md bg-mustard-100 px-1.5 py-0.5 font-bold text-mustard-800 dark:bg-mustard-800/40 dark:text-mustard-200">
                <Icon name="lock" className="h-3 w-3" />
                비밀글
              </span>
            )}
            {it.mine && <span className="rounded-md bg-mustard-200 px-1.5 py-0.5 font-bold text-mustard-800">내 글</span>}
          </div>
          <h1 className={`text-2xl font-bold leading-snug ${hidden ? "text-ink-400" : "text-ink-900 dark:text-ink-50"}`}>{hidden ? "비밀글이에요" : it.title}</h1>
          <p className="text-xs text-ink-400">
            {!hidden && it.nickname ? `${it.nickname} · ` : ""}
            {when(it.created_at)}
          </p>
        </header>

        {hidden ? (
          <p className="text-sm text-ink-400">작성자와 관리자만 내용을 볼 수 있어요.</p>
        ) : editing ? (
          <InquiryEditForm
            item={it}
            onCancel={() => setEditing(false)}
            onSave={async (patch) => {
              const next = await editInquiry(it.id, patch);
              setD({ ...d, inquiry: { ...next, mine: true } });
              setEditing(false);
            }}
          />
        ) : (
          <>
            <p className="whitespace-pre-wrap break-words text-[15px] leading-relaxed text-ink-700 dark:text-ink-200">{it.message}</p>
            {it.game_id && (
              <a
                href={`/g/${it.game_id}`}
                className="inline-flex w-fit items-center gap-1.5 rounded-xl bg-sage-50 px-3 py-1.5 text-xs font-semibold text-sage-700 ring-1 ring-sage-200 hover:bg-sage-100 dark:bg-sage-950/40 dark:text-sage-200 dark:ring-sage-800"
              >
                <Icon name="game" className="h-4 w-4" />
                함께 보낸 게임 기록 보기
              </a>
            )}
            {d.canEdit && (
              <button type="button" onClick={() => setEditing(true)} className="inline-flex w-fit items-center gap-1 self-end rounded-full px-3 py-1.5 text-xs font-semibold text-ink-500 ring-1 ring-ink-200 hover:bg-ink-50 dark:ring-ink-700 dark:hover:bg-ink-800">
                <Icon name="edit" className="h-3.5 w-3.5" />
                수정
              </button>
            )}
            {it.mine && !d.canEdit && <p className="self-end text-xs text-ink-400">답변이 달려서 글은 고칠 수 없어요. 아래 댓글로 이어서 남겨 주세요.</p>}
          </>
        )}

        {!hidden && it.reply && (
          <div className="rounded-2xl border-l-4 border-sage-500 bg-sage-50 px-5 py-4 dark:bg-sage-950/40">
            <p className="mb-1.5 flex items-center gap-2 text-xs font-bold text-sage-700 dark:text-sage-300">
              <Icon name="chat" className="h-3.5 w-3.5" />
              관리자 답변
              {it.replied_at && <span className="font-normal text-ink-400">{when(it.replied_at)}</span>}
            </p>
            <p className="whitespace-pre-wrap break-words text-[15px] leading-relaxed text-ink-800 dark:text-ink-100">{it.reply}</p>
          </div>
        )}

        {!hidden && (d.comments.length > 0 || d.canComment) && (
          <div className="border-t border-ink-100 pt-5 dark:border-ink-800">
            <h2 className="mb-3 text-sm font-bold text-ink-700 dark:text-ink-200">
              댓글 {d.comments.length > 0 && <span className="text-ink-400">{d.comments.length}</span>}
            </h2>
            <CommentThread inquiryId={it.id} comments={d.comments} canComment={d.canComment} asAdmin={d.viewerIsAdmin && !it.mine} onChange={(c) => setD({ ...d, comments: c })} />
          </div>
        )}
      </article>
    </div>
  );
}
