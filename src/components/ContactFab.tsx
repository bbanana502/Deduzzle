"use client";

import { Icon } from "@/components/icons/Icon";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { FAQ } from "@/lib/faq";
import { useUnreadReplies } from "@/lib/useUnreadReplies";

const fab =
  "inline-flex h-12 items-center justify-center gap-2 rounded-full bg-paper text-sm font-bold text-ink-700 shadow-lg ring-1 ring-ink-200 transition hover:-translate-y-0.5 hover:shadow-xl active:scale-95 dark:bg-ink-900 dark:text-ink-200 dark:ring-ink-700";

/** 자주 묻는 질문 창 (? 버튼) */
function FaqPanel({ onClose }: { onClose: () => void }) {
  const [open, setOpen] = useState<number | null>(0);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    const onDown = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node) && !(e.target as HTMLElement).closest("[data-faq-toggle]")) onClose();
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onDown);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onDown);
    };
  }, [onClose]);

  return (
    <div
      ref={ref}
      role="dialog"
      aria-label="자주 묻는 질문"
      className="rise flex max-h-[min(70vh,560px)] w-[min(92vw,380px)] flex-col overflow-hidden rounded-3xl border border-ink-200 bg-paper shadow-2xl dark:border-ink-700 dark:bg-ink-900"
    >
      <div className="flex items-center justify-between border-b border-ink-100 px-5 py-3.5 dark:border-ink-800">
        <h2 className="text-base font-bold text-ink-900 dark:text-ink-50">자주 묻는 질문</h2>
        <button type="button" onClick={onClose} aria-label="닫기" className="rounded-full p-1 text-ink-400 hover:bg-ink-100 hover:text-ink-700 dark:hover:bg-ink-800">
          <Icon name="close" className="h-4 w-4" />
        </button>
      </div>
      <ul className="flex-1 overflow-y-auto">
        {FAQ.map((f, i) => (
          <li key={f.q} className="border-b border-ink-100 last:border-b-0 dark:border-ink-800">
            <button
              type="button"
              onClick={() => setOpen((o) => (o === i ? null : i))}
              aria-expanded={open === i}
              className="flex w-full items-center gap-2 px-5 py-3 text-left text-sm font-semibold text-ink-800 hover:bg-ink-50 dark:text-ink-100 dark:hover:bg-ink-800/60"
            >
              <span className="text-sage-600">Q.</span>
              <span className="flex-1">{f.q}</span>
              <svg viewBox="0 0 24 24" aria-hidden className={`h-4 w-4 fill-none stroke-ink-400 stroke-2 transition ${open === i ? "rotate-180" : ""}`}>
                <path d="m6 9 6 6 6-6" />
              </svg>
            </button>
            {open === i && <p className="px-5 pb-4 pl-11 text-sm leading-relaxed text-ink-600 dark:text-ink-300">{f.a}</p>}
          </li>
        ))}
      </ul>
      <Link href="/contact" onClick={onClose} className="border-t border-ink-100 px-5 py-3 text-center text-sm font-bold text-sage-700 hover:bg-sage-50 dark:border-ink-800 dark:text-sage-300 dark:hover:bg-ink-800">
        답을 못 찾았다면 문의하기 →
      </Link>
    </div>
  );
}

/**
 * 오른쪽 아래 떠 있는 버튼들: [?] 자주 묻는 질문 + [문의하기] (새 답변 수 표시)
 * - 관리자 화면(로그인 포함)에서는 모두 숨긴다 (관리자 로그인 화면은 같은 자리에 이스터 에그가 있음)
 * - 문의 화면에서는 [?]만
 * - 화면 아래에 고정 막대가 있으면(정답 화면) 그 위로: body[data-bottom-bar]
 */
export function ContactFab() {
  const pathname = usePathname();
  const [faq, setFaq] = useState(false);
  const unread = useUnreadReplies();
  if (pathname.startsWith("/admin")) return null;
  const onContact = pathname.startsWith("/contact");

  return (
    <div className="contact-fab fixed bottom-4 right-4 z-30 flex flex-col items-end gap-2.5">
      {faq && <FaqPanel onClose={() => setFaq(false)} />}
      <div className="flex items-center gap-2.5">
        <button
          type="button"
          data-faq-toggle
          onClick={() => setFaq((v) => !v)}
          aria-expanded={faq}
          aria-label="자주 묻는 질문"
          className={`${fab} w-12 ${faq ? "!bg-sage-600 !text-white !ring-sage-600" : ""}`}
        >
          <Icon name={faq ? "close" : "question"} className="h-5 w-5" />
        </button>
        {!onContact && (
          <Link href={unread ? "/contact?tab=mine" : "/contact/new"} aria-label={unread ? `문의하기 (새 답변 ${unread}개)` : "문의하기"} className={`${fab} relative w-12 sm:w-auto sm:px-4`}>
            <svg viewBox="0 0 24 24" aria-hidden className="h-5 w-5 fill-none stroke-current stroke-2 [stroke-linecap:round] [stroke-linejoin:round]">
              <path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12Z" />
              <path d="M9 10h6M9 14h4" />
            </svg>
            <span className="hidden sm:inline">{unread ? "새 답변" : "문의하기"}</span>
            {unread > 0 && (
              <span className="absolute -right-1 -top-1 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-clay-500 px-1.5 text-[11px] font-bold text-white ring-2 ring-paper dark:ring-ink-900">
                {unread}
              </span>
            )}
          </Link>
        )}
      </div>
    </div>
  );
}
