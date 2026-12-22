"use client";

import { Icon } from "@/components/icons/Icon";
import { useState } from "react";
import { sendInquiry } from "@/lib/api";
import { ensureSession } from "@/lib/supabase/ensureSession";
import { useSubmitLock } from "@/lib/hooks/useSubmitLock";
import { AttachPicker, type Attached } from "./AttachPicker";
import { INQUIRY_CATEGORIES, INQUIRY_MAX_LENGTH, INQUIRY_TITLE_MAX_LENGTH, inquiryFieldErrors, type InquiryFieldErrors, type BoardInquiry, type InquiryCategory } from "@/lib/inquiry";

/** 문의 올리기 (공개글 / 비밀글). 보내는 중에는 버튼을 잠가서 여러 번 눌러도 한 건만 접수된다 */
export function ContactForm({ onSent }: { onSent: (inquiry: BoardInquiry) => void }) {
  const [category, setCategory] = useState<InquiryCategory>("bug");
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [email, setEmail] = useState("");
  const [isPrivate, setIsPrivate] = useState(false);
  const [attached, setAttached] = useState<Attached>({ gameId: null, photos: [] });
  const [error, setError] = useState<string | null>(null);
  // 칸마다 문제를 그 칸 바로 밑에 보여준다
  const [fieldErrors, setFieldErrors] = useState<InquiryFieldErrors>({});
  const clearField = (k: keyof InquiryFieldErrors) => setFieldErrors((f) => (f[k] ? { ...f, [k]: undefined } : f));
  const border = (k: keyof InquiryFieldErrors) => (fieldErrors[k] ? "border-2 border-clay-400 bg-paper" : "border-2 border-ink-200 bg-paper");
  const [sent, setSent] = useState(false);
  const { pending, run } = useSubmitLock();

  const submit = () =>
    run(async () => {
      const errors = inquiryFieldErrors({ title, message, email });
      setFieldErrors(errors);
      if (Object.values(errors).some(Boolean)) {
        // 첫 번째로 문제가 있는 칸으로 이동
        const first = (["title", "message", "email"] as const).find((k) => errors[k]);
        document.getElementById(`inquiry-${first}`)?.focus();
        return;
      }
      setError(null);
      try {
        await ensureSession();
        const inquiry = await sendInquiry({
          category,
          title: title.trim(),
          message: message.trim(),
          email: email.trim() || undefined,
          isPrivate,
          gameId: attached.gameId ?? undefined,
          attachments: attached.photos.map((p) => p.path),
        });
        setTitle("");
        setMessage("");
        setAttached({ gameId: null, photos: [] });
        setSent(true);
        onSent(inquiry);
      } catch (e) {
        setError(e instanceof Error ? e.message : "문의를 보내지 못했어요.");
      }
    });

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        void submit();
      }}
      className="flex flex-col gap-5 rounded-3xl border border-ink-200 bg-paper p-6 shadow-sm sm:p-8 dark:border-ink-800 dark:bg-ink-900"
    >
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 text-base font-bold text-ink-800 dark:text-ink-100">어떤 문의인가요?</legend>
        <div className="flex flex-wrap gap-2">
          {INQUIRY_CATEGORIES.map((c) => (
            <button
              key={c.value}
              type="button"
              onClick={() => setCategory(c.value)}
              aria-pressed={category === c.value}
              className={`h-10 rounded-full px-4 text-sm font-semibold transition active:scale-95 ${
                category === c.value ? "bg-sage-600 text-white shadow-sm" : "bg-ink-100 text-ink-600 hover:bg-ink-200 dark:bg-ink-800 dark:text-ink-300"
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>
      </fieldset>

      <label className="flex flex-col gap-2">
        <span className="text-base font-bold text-ink-800 dark:text-ink-100">제목</span>
        <input
          id="inquiry-title"
          value={title}
          onChange={(e) => {
            setTitle(e.target.value);
            setSent(false);
            clearField("title");
          }}
          aria-invalid={!!fieldErrors.title}
          maxLength={INQUIRY_TITLE_MAX_LENGTH}
          required
          placeholder="한 줄로 요약해 주세요 (예: 5자리 정답을 맞혔는데 점수가 안 나와요)"
          className={`h-12 w-full rounded-2xl ${border("title")} px-4 text-[15px] focus:border-sage-500 focus:outline-none dark:border-ink-700 dark:bg-ink-950`}
        />
        {fieldErrors.title && <span className="text-sm text-clay-600">{fieldErrors.title}</span>}
      </label>

      <label className="flex flex-col gap-2">
        <span className="text-base font-bold text-ink-800 dark:text-ink-100">내용</span>
        <textarea
          id="inquiry-message"
          value={message}
          onChange={(e) => {
            setMessage(e.target.value);
            setSent(false);
            clearField("message");
          }}
          aria-invalid={!!fieldErrors.message}
          maxLength={INQUIRY_MAX_LENGTH}
          rows={6}
          required
          placeholder="무슨 일이 있었는지 자세히 적어 주세요. 오류라면 어떤 화면에서 무엇을 눌렀는지 알려 주시면 빨리 고칠 수 있어요."
          className={`w-full rounded-2xl ${border("message")} p-4 text-[15px] focus:border-sage-500 focus:outline-none dark:border-ink-700 dark:bg-ink-950`}
        />
        <span className="flex justify-between gap-3 text-xs">
          <span className="text-sm text-clay-600">{fieldErrors.message}</span>
          <span className="shrink-0 text-ink-400">
            {message.length}/{INQUIRY_MAX_LENGTH}
          </span>
        </span>
      </label>

      <AttachPicker value={attached} onChange={setAttached} />

      <label className="flex flex-col gap-2">
        <span className="text-base font-bold text-ink-800 dark:text-ink-100">
          답장 받을 이메일 <span className="text-sm font-normal text-ink-400">(선택)</span>
        </span>
        <input
          id="inquiry-email"
          type="email"
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            clearField("email");
          }}
          aria-invalid={!!fieldErrors.email}
          maxLength={200}
          placeholder="공개되지 않아요. 비워 두면 Google 로그인 메일로 보내드려요 (게스트는 게시판에서 확인)"
          className={`h-12 w-full rounded-2xl ${border("email")} px-4 focus:border-sage-500 focus:outline-none dark:border-ink-700 dark:bg-ink-950`}
        />
        {fieldErrors.email && <span className="text-sm text-clay-600">{fieldErrors.email}</span>}
      </label>

      <label className="flex cursor-pointer items-start gap-3 rounded-2xl bg-ink-50 p-4 dark:bg-ink-800/60">
        <input
          type="checkbox"
          checked={isPrivate}
          onChange={(e) => setIsPrivate(e.target.checked)}
          className="mt-0.5 size-5 shrink-0 accent-sage-600"
        />
        <span className="flex flex-col gap-0.5">
          <span className="flex items-center gap-1.5 text-[15px] font-bold text-ink-800 dark:text-ink-100"><Icon name="lock" className="h-4 w-4" />비밀글로 올리기</span>
          <span className="text-sm text-ink-500 dark:text-ink-400">
            {isPrivate
              ? "나와 관리자만 내용과 답변을 볼 수 있어요. 다른 사람에게는 \"비밀글\"로만 보여요."
              : "공개글은 문의 게시판에서 누구나 볼 수 있어요. 개인정보가 들어 있다면 비밀글로 올려 주세요."}
          </span>
        </span>
      </label>

      {error && <p className="whitespace-pre-line text-sm text-clay-600">{error}</p>}
      {sent && <p role="status" className="text-sm font-semibold text-sage-700 dark:text-sage-300">문의를 올렸어요. 답변이 오면 아래 게시판의 내 글에 보여요.</p>}

      <button
        type="submit"
        disabled={pending}
        aria-busy={pending}
        className="h-14 rounded-2xl bg-sage-600 text-lg font-bold text-white shadow-sm transition hover:bg-sage-500 active:scale-[0.99] disabled:opacity-60"
      >
        {pending ? "올리는 중..." : isPrivate ? "비밀글로 문의 올리기" : "문의 올리기"}
      </button>
    </form>
  );
}
