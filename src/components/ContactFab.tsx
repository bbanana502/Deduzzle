"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

/**
 * 어느 화면에서나 오른쪽 아래에 떠 있는 [문의하기].
 * - 관리자 로그인 화면에서는 숨긴다 (같은 자리에 비밀번호 힌트 이스터 에그가 있음)
 * - 문의 화면에서는 필요 없으니 숨긴다
 * - 화면 아래에 고정 막대가 있으면(정답 화면) 그 위로 올라간다: body[data-bottom-bar]
 */
export function ContactFab() {
  const pathname = usePathname();
  if (pathname === "/admin/login" || pathname === "/contact") return null;
  return (
    <Link
      href="/contact"
      aria-label="문의하기"
      className="contact-fab fixed bottom-4 right-4 z-30 inline-flex h-12 items-center gap-2 rounded-full bg-paper px-4 text-sm font-bold text-ink-700 shadow-lg ring-1 ring-ink-200 transition hover:-translate-y-0.5 hover:shadow-xl active:scale-95 dark:bg-ink-900 dark:text-ink-200 dark:ring-ink-700"
    >
      <svg viewBox="0 0 24 24" aria-hidden className="h-5 w-5 fill-none stroke-current stroke-2 [stroke-linecap:round] [stroke-linejoin:round]">
        <path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12Z" />
        <path d="M9 10h6M9 14h4" />
      </svg>
      <span className="hidden sm:inline">문의하기</span>
    </Link>
  );
}
