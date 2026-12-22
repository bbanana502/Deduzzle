"use client";

import { useState } from "react";
import { postComment } from "@/lib/api";
import { INQUIRY_COMMENT_MAX_LENGTH, type InquiryComment } from "@/lib/inquiry";
import { useSubmitLock } from "@/lib/hooks/useSubmitLock";
import { Icon } from "../icons/Icon";

function when(iso: string) {
  return new Date(iso).toLocaleString("ko-KR", { month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit" });
}

/**
 * 문의 아래 댓글: 관리자 댓글은 초록 말풍선(왼쪽), 작성자 댓글은 오른쪽.
 * canComment(작성자·관리자)일 때만 입력칸이 보인다.
 */
export function CommentThread({
  inquiryId,
  comments,
  canComment,
  asAdmin = false,
  onChange,
}: {
  inquiryId: string;
  comments: InquiryComment[];
  canComment: boolean;
  /** 관리자 화면에서 쓰는 중 (입력칸 안내만 바뀐다) */
  asAdmin?: boolean;
  onChange: (next: InquiryComment[]) => void;
}) {
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const { pending, run } = useSubmitLock();

  const send = () =>
    run(async () => {
      if (!text.trim()) return setError("댓글을 적어 주세요.");
      setError(null);
      try {
        onChange(await postComment(inquiryId, text.trim()));
        setText("");
      } catch (e) {
        setError(e instanceof Error ? e.message : "댓글을 달지 못했어요.");
      }
    });

  if (!comments.length && !canComment) return null;

  return (
    <section className="flex flex-col gap-3">
      {comments.length > 0 && (
        <ol className="flex flex-col gap-2.5">
          {comments.map((c) => (
            <li key={c.id} className={`flex flex-col gap-1 ${c.isAdmin ? "items-start" : "items-end"}`}>
              <span className="flex items-center gap-1.5 px-1 text-[11px] text-ink-400">
                {c.isAdmin ? (
                  <>
                    <Icon name="chat" className="h-3 w-3 text-sage-600" />
                    <b className="text-sage-700 dark:text-sage-300">관리자</b>
                  </>
                ) : (
                  <b className="text-ink-500">{c.mine ? "나" : "작성자"}</b>
                )}
                · {when(c.createdAt)}
              </span>
              <p
                className={`max-w-[85%] whitespace-pre-wrap break-words rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                  c.isAdmin
                    ? "rounded-tl-md bg-sage-50 text-ink-800 ring-1 ring-sage-200 dark:bg-sage-950/40 dark:text-ink-100 dark:ring-sage-800"
                    : "rounded-tr-md bg-ink-100 text-ink-800 dark:bg-ink-800 dark:text-ink-100"
                }`}
              >
                {c.body}
              </p>
            </li>
          ))}
        </ol>
      )}

      {canComment && (
        <div className="flex flex-col gap-2">
          <div className="flex items-end gap-2">
            <textarea
              value={text}
              onChange={(e) => {
                setText(e.target.value);
                if (error) setError(null);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) send();
              }}
              maxLength={INQUIRY_COMMENT_MAX_LENGTH}
              rows={2}
              placeholder={asAdmin ? "관리자로 댓글 달기 (작성자에게 알림이 가요)" : "댓글로 이어서 남기기 (관리자에게 알림이 가요)"}
              aria-label="댓글"
              className="min-h-12 flex-1 resize-y rounded-2xl border-2 border-ink-200 bg-paper px-4 py-2.5 text-sm focus:border-sage-500 focus:outline-none dark:border-ink-700 dark:bg-ink-950"
            />
            <button
              type="button"
              onClick={send}
              disabled={pending}
              className="h-12 shrink-0 rounded-2xl bg-sage-600 px-5 text-sm font-bold text-white transition hover:bg-sage-500 disabled:opacity-60"
            >
              {pending ? "…" : "등록"}
            </button>
          </div>
          {error && <p className="text-xs text-clay-600">{error}</p>}
        </div>
      )}
    </section>
  );
}
