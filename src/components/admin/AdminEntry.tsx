"use client";

import Link from "next/link";
import { useIsAdmin } from "@/lib/useIsAdmin";

const lock = (
  <svg viewBox="0 0 24 24" aria-hidden className="h-3.5 w-3.5 fill-none stroke-current stroke-2 [stroke-linecap:round] [stroke-linejoin:round]">
    <rect x="5" y="11" width="14" height="10" rx="2" />
    <path d="M8 11V8a4 4 0 0 1 8 0v3" />
  </svg>
);

/** 처음 화면 아래: 관리자면 [관리자 페이지], 아니면 [관리자 로그인]. 게임과 따로 쓰도록 새 탭으로 연다 */
export function AdminEntry() {
  const admin = useIsAdmin();
  return admin ? (
    <Link
      href="/admin"
      target="_blank"
      rel="noopener"
      className="inline-flex items-center gap-1.5 rounded-full bg-clay-100 px-3 py-1.5 text-xs font-bold text-clay-700 transition hover:bg-clay-200 dark:bg-clay-950 dark:text-clay-300"
    >
      {lock}
      관리자 페이지 ↗
    </Link>
  ) : (
    <Link
      href="/admin/login"
      target="_blank"
      rel="noopener"
      className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold text-ink-400 ring-1 ring-ink-200 transition hover:bg-ink-50 hover:text-ink-600 dark:ring-ink-700 dark:hover:bg-ink-800"
    >
      {lock}
      관리자 로그인 ↗
    </Link>
  );
}
