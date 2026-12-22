"use client";

import { Icon } from "@/components/icons/Icon";
import { useState } from "react";
import { useSubmitLock } from "@/lib/hooks/useSubmitLock";
import {
  INQUIRY_CATEGORIES,
  INQUIRY_MAX_LENGTH,
  INQUIRY_TITLE_MAX_LENGTH,
  inquiryFieldErrors,
  type BoardInquiry,
  type InquiryCategory,
  type InquiryFieldErrors,
} from "@/lib/inquiry";

const field = (bad?: string) =>
  `w-full rounded-xl border-2 ${bad ? "border-clay-400" : "border-ink-200"} bg-paper px-3 text-sm focus:border-sage-500 focus:outline-none dark:border-ink-700 dark:bg-ink-950`;

/** 내 문의 고치기 (게시판 안에서 바로). 해결된 문의는 버튼 자체가 안 보인다 */
export function InquiryEditForm({
  item,
  onCancel,
  onSave,
}: {
  item: BoardInquiry;
  onCancel: () => void;
  onSave: (patch: { title: string; message: string; category: InquiryCategory; isPrivate: boolean }) => Promise<void>;
}) {
  const [title, setTitle] = useState(item.title ?? "");
  const [message, setMessage] = useState(item.message ?? "");
  const [category, setCategory] = useState<InquiryCategory>(item.category);
  const [isPrivate, setIsPrivate] = useState(item.is_private);
  const [errors, setErrors] = useState<InquiryFieldErrors>({});
  const [error, setError] = useState<string | null>(null);
  const { pending, run } = useSubmitLock();

  const save = () =>
    run(async () => {
      const e = inquiryFieldErrors({ title, message, email: "" });
      setErrors(e);
      if (e.title || e.message) return;
      setError(null);
      try {
        await onSave({ title: title.trim(), message: message.trim(), category, isPrivate });
      } catch (err) {
        setError(err instanceof Error ? err.message : "고치지 못했어요.");
      }
    });

  return (
    <div className="flex flex-col gap-2.5 rounded-2xl bg-ink-50 p-3 dark:bg-ink-800/50">
      <div className="flex flex-wrap gap-1.5">
        {INQUIRY_CATEGORIES.map((c) => (
          <button
            key={c.value}
            type="button"
            onClick={() => setCategory(c.value)}
            aria-pressed={category === c.value}
            className={`h-8 rounded-full px-3 text-xs font-semibold ${category === c.value ? "bg-sage-600 text-white" : "bg-paper text-ink-600 ring-1 ring-ink-200 dark:bg-ink-900 dark:text-ink-300 dark:ring-ink-700"}`}
          >
            {c.label}
          </button>
        ))}
      </div>
      <label className="flex flex-col gap-1">
        <input
          value={title}
          onChange={(e) => {
            setTitle(e.target.value);
            setErrors((x) => ({ ...x, title: undefined }));
          }}
          maxLength={INQUIRY_TITLE_MAX_LENGTH}
          aria-label="제목"
          aria-invalid={!!errors.title}
          className={`h-10 font-semibold ${field(errors.title)}`}
        />
        {errors.title && <span className="text-xs text-clay-600">{errors.title}</span>}
      </label>
      <label className="flex flex-col gap-1">
        <textarea
          value={message}
          onChange={(e) => {
            setMessage(e.target.value);
            setErrors((x) => ({ ...x, message: undefined }));
          }}
          maxLength={INQUIRY_MAX_LENGTH}
          rows={4}
          aria-label="내용"
          aria-invalid={!!errors.message}
          className={`py-2 leading-relaxed ${field(errors.message)}`}
        />
        {errors.message && <span className="text-xs text-clay-600">{errors.message}</span>}
      </label>
      <label className="flex cursor-pointer items-center gap-2 text-xs text-ink-600 dark:text-ink-300">
        <input type="checkbox" checked={isPrivate} onChange={(e) => setIsPrivate(e.target.checked)} className="h-4 w-4 accent-sage-600" />
        <Icon name="lock" className="h-3.5 w-3.5" />비밀글 (나와 관리자만 보기)
      </label>
      {error && <p className="text-xs text-clay-600">{error}</p>}
      <div className="flex justify-end gap-2">
        <button type="button" onClick={onCancel} disabled={pending} className="h-9 rounded-xl px-4 text-sm font-semibold text-ink-500 hover:bg-ink-100 dark:hover:bg-ink-800">
          취소
        </button>
        <button type="button" onClick={save} disabled={pending} className="h-9 rounded-xl bg-sage-600 px-4 text-sm font-bold text-white hover:bg-sage-500 disabled:opacity-60">
          {pending ? "저장 중..." : "저장"}
        </button>
      </div>
    </div>
  );
}
