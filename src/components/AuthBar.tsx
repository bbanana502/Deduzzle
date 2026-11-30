"use client";

import type { AuthUser } from "@/lib/supabase/auth";
import { GoogleMark } from "./auth/GoogleMark";
import { LoginNotice, useLoginFlow } from "./auth/useLoginFlow";

/**
 * 시작 화면 맨 위 줄.
 * - 익명: 왼쪽 [← 처음 화면](로그인 선택으로 돌아가기), 오른쪽 [Google로 로그인]
 * - 로그인: 오른쪽 프로필 + 로그아웃
 */
export function AuthBar({ user, onBack, onSignOut }: { user: AuthUser | null; onBack: () => void; onSignOut: () => void }) {
  const { busy, notice, clearNotice, login } = useLoginFlow();
  const loggedIn = user && !user.isAnonymous;

  return (
    <div className="flex w-full items-start justify-between gap-3">
      {loggedIn ? (
        <span />
      ) : (
        <button
          type="button"
          onClick={onBack}
          className="inline-flex h-11 items-center gap-1.5 rounded-full px-3 text-sm font-semibold text-ink-600 transition hover:bg-ink-100 active:scale-95 dark:text-ink-300 dark:hover:bg-ink-800"
        >
          <svg viewBox="0 0 24 24" className="h-5 w-5 fill-none stroke-current stroke-2 [stroke-linecap:round] [stroke-linejoin:round]">
            <path d="M15 18l-6-6 6-6" />
          </svg>
          처음 화면
        </button>
      )}

      <div className="flex flex-col items-end gap-2">
        {loggedIn ? (
          <div className="flex items-center gap-2 rounded-full bg-paper py-1 pl-1 pr-2 shadow-sm ring-1 ring-ink-200 dark:bg-ink-900 dark:ring-ink-700">
            {user.avatarUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={user.avatarUrl} alt="" className="h-9 w-9 rounded-full" referrerPolicy="no-referrer" />
            ) : (
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-sage-600 font-bold text-white">
                {(user.name ?? user.email ?? "?").slice(0, 1)}
              </span>
            )}
            <span className="max-w-[9rem] truncate text-sm font-semibold text-ink-700 dark:text-ink-200">{user.name ?? user.email}</span>
            <button
              type="button"
              onClick={onSignOut}
              className="rounded-full px-3 py-1.5 text-xs font-medium text-ink-500 hover:bg-ink-100 dark:hover:bg-ink-800"
            >
              로그아웃
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => login()}
            disabled={busy}
            className="inline-flex h-11 items-center gap-2 rounded-full bg-paper px-4 text-sm font-semibold text-ink-700 shadow-sm ring-1 ring-ink-200 transition hover:bg-ink-50 active:scale-95 disabled:opacity-60 dark:bg-ink-900 dark:text-ink-200 dark:ring-ink-700"
          >
            <GoogleMark />
            {busy ? "이동 중..." : "Google로 로그인"}
          </button>
        )}
        <LoginNotice notice={notice} onClose={clearNotice} onUseExisting={() => login(true)} />
      </div>
    </div>
  );
}
