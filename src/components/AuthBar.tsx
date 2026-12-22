"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import type { AuthUser } from "@/lib/supabase/auth";
import { GoogleMark } from "./auth/GoogleMark";
import { LoginNotice, useLoginFlow } from "./auth/useLoginFlow";
import { useIsAdmin } from "@/lib/useIsAdmin";
import { useFriendRequests } from "@/lib/useFriendRequests";
import { useUnreadReplies } from "@/lib/useUnreadReplies";

/**
 * 시작 화면 맨 위 줄.
 * - 왼쪽 [← 처음 화면] (/ 로 이동)
 * - 익명: 오른쪽 [Google로 로그인]
 * - 로그인: 오른쪽 프로필 → 누르면 메뉴(다른 Google 계정으로 바꾸기 · 게스트로 플레이 · 로그아웃)
 */
export function AuthBar({
  user,
  username,
  onBack,
  onSignOut,
  onSwitchToGuest,
}: {
  /** undefined = 아직 로그인 상태를 확인 중 (그동안은 버튼도 프로필도 그리지 않는다) */
  user: AuthUser | null | undefined;
  username: string | null;
  onBack: () => void;
  onSignOut: () => void;
  onSwitchToGuest: () => void;
}) {
  const { busy, notice, clearNotice, login } = useLoginFlow();
  const loggedIn = user && !user.isAnonymous;

  return (
    <div className="flex w-full items-start justify-between gap-3">
      {/* 로그인 여부와 상관없이 처음 화면(/)으로 */}
      <button
        type="button"
        onClick={onBack}
        className="inline-flex h-11 items-center gap-1.5 rounded-full px-3 text-sm font-semibold text-ink-600 transition hover:bg-ink-100 active:scale-95 dark:text-ink-300 dark:hover:bg-ink-800"
      >
        <svg
          viewBox="0 0 24 24"
          className="h-5 w-5 fill-none stroke-current stroke-2 [stroke-linecap:round] [stroke-linejoin:round]"
        >
          <path d="M15 18l-6-6 6-6" />
        </svg>
        처음 화면
      </button>

      <div className="flex flex-col items-end gap-2">
        {user === undefined ? (
          // 로그인 상태 확인 중: 로그인 버튼이 잠깐 보였다가 프로필로 바뀌는 깜빡임 방지
          <span aria-hidden className="h-11 w-36 animate-pulse rounded-full bg-ink-100 dark:bg-ink-800" />
        ) : loggedIn ? (
          <AccountMenu
            user={user}
            username={username}
            busy={busy}
            onSwitchAccount={() => login(true, true)}
            onSwitchToGuest={onSwitchToGuest}
            onSignOut={onSignOut}
          />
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
        <LoginNotice
          notice={notice}
          onClose={clearNotice}
          onUseExisting={() => login(true)}
        />
      </div>
    </div>
  );
}

function Avatar({ user, size }: { user: AuthUser; size: string }) {
  return user.avatarUrl ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={user.avatarUrl}
      alt=""
      className={`${size} rounded-full`}
      referrerPolicy="no-referrer"
    />
  ) : (
    <span
      className={`${size} flex items-center justify-center rounded-full bg-sage-600 font-bold text-white`}
    >
      {(user.name ?? user.email ?? "?").slice(0, 1)}
    </span>
  );
}

/** 프로필 버튼 + 계정 메뉴 (바깥을 누르거나 Esc로 닫힘) */
export function AccountMenu({
  user,
  username,
  busy,
  onSwitchAccount,
  onSwitchToGuest,
  onSignOut,
}: {
  user: AuthUser;
  username: string | null;
  busy: boolean;
  onSwitchAccount: () => void;
  onSwitchToGuest: () => void;
  onSignOut: () => void;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const isAdmin = useIsAdmin([user.id]);
  const unread = useUnreadReplies();
  const friendRequests = useFriendRequests(!user.isAnonymous && !!username);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const item =
    "flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-ink-700 transition hover:bg-ink-50 disabled:opacity-50 dark:text-ink-200 dark:hover:bg-ink-800";
  const icon =
    "h-5 w-5 shrink-0 fill-none stroke-current stroke-2 text-ink-400 [stroke-linecap:round] [stroke-linejoin:round]";

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={unread + friendRequests > 0 ? `계정 메뉴 · 새 알림 ${unread + friendRequests}개` : undefined}
        className="relative flex items-center gap-2 rounded-full bg-paper py-1 pl-1 pr-3 shadow-sm ring-1 ring-ink-200 transition hover:shadow-md dark:bg-ink-900 dark:ring-ink-700"
      >
        <Avatar user={user} size="h-9 w-9" />
        {unread + friendRequests > 0 && <span aria-hidden className="absolute left-7 top-0.5 h-3 w-3 rounded-full bg-clay-500 ring-2 ring-paper dark:ring-ink-900" />}
        <span className="max-w-[9rem] truncate text-sm font-semibold text-ink-700 dark:text-ink-200">
          {username ?? user.name ?? user.email}
        </span>
        <svg
          viewBox="0 0 24 24"
          className={`h-4 w-4 fill-none stroke-current stroke-2 text-ink-400 transition ${open ? "rotate-180" : ""}`}
        >
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>

      {open && (
        <div
          role="menu"
          className="pop absolute right-0 top-full z-30 mt-2 w-72 rounded-2xl bg-paper p-2 shadow-xl ring-1 ring-ink-200 dark:bg-ink-900 dark:ring-ink-700"
        >
          <div className="flex items-center gap-3 px-3 py-2.5">
            <Avatar user={user} size="h-10 w-10" />
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-ink-800 dark:text-ink-100">
                {username ?? user.name ?? "Google 계정"}
              </p>
              {user.email && (
                <p className="truncate text-xs text-ink-500">{user.email}</p>
              )}
            </div>
          </div>
          <div className="my-1 h-px bg-ink-100 dark:bg-ink-800" />
          <Link
            href="/me"
            role="menuitem"
            className={item}
            onClick={() => setOpen(false)}
          >
            <svg viewBox="0 0 24 24" className={icon}>
              <path d="M3 3h18v18H3zM7 17v-4M12 17V7M17 17v-7" />
            </svg>
            내 프로필 · 게임 기록
          </Link>
          {!user.isAnonymous && username && (
            <Link href="/friends" role="menuitem" className={item} onClick={() => setOpen(false)}>
              <svg viewBox="0 0 24 24" className={icon}>
                <circle cx="9" cy="8" r="3.5" />
                <path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 4.5a3.5 3.5 0 0 1 0 7M18 14a6.5 6.5 0 0 1 3.5 6" />
              </svg>
              친구
              {friendRequests > 0 && <span className="ml-auto rounded-full bg-clay-500 px-1.5 text-[11px] font-bold text-white">{friendRequests}</span>}
            </Link>
          )}
          <Link href="/puzzles" role="menuitem" className={item} onClick={() => setOpen(false)}>
            <svg viewBox="0 0 24 24" className={icon}>
              <path d="M9.5 4h3v1.5a1.75 1.75 0 0 0 3.5 0V4H20v5.5h-1.5a1.75 1.75 0 0 0 0 3.5H20V20h-5.5v-1.5a1.75 1.75 0 0 0-3.5 0V20H4v-5.5h1.5a1.75 1.75 0 0 0 0-3.5H4V4Z" />
            </svg>
            문제 게시판
          </Link>
          <Link href="/make" role="menuitem" className={item} onClick={() => setOpen(false)}>
            <svg viewBox="0 0 24 24" className={icon}>
              <rect x="4" y="4" width="16" height="16" rx="4.5" />
              <path d="M12 8.5v7M8.5 12h7" />
            </svg>
            문제 만들기
          </Link>
          <Link href="/contact?tab=mine" role="menuitem" className={item} onClick={() => setOpen(false)}>
            <svg viewBox="0 0 24 24" className={icon}>
              <path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12Z" />
            </svg>
            내 문의
            {unread > 0 && <span className="ml-auto rounded-full bg-clay-500 px-1.5 text-[11px] font-bold text-white">{unread}</span>}
          </Link>
          {isAdmin && (
            <Link href="/admin" target="_blank" rel="noopener" role="menuitem" className={item} onClick={() => setOpen(false)}>
              <svg viewBox="0 0 24 24" className={icon}>
                <rect x="5" y="11" width="14" height="10" rx="2" />
                <path d="M8 11V8a4 4 0 0 1 8 0v3" />
              </svg>
              관리자 페이지 ↗
            </Link>
          )}
          <button
            type="button"
            role="menuitem"
            onClick={onSwitchAccount}
            disabled={busy}
            className={item}
          >
            <svg viewBox="0 0 24 24" className={icon}>
              <path d="M16 3l4 4-4 4M20 7H8M8 21l-4-4 4-4M4 17h12" />
            </svg>
            {busy ? "이동 중..." : "다른 Google 계정으로 바꾸기"}
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setOpen(false);
              onSwitchToGuest();
            }}
            className={item}
          >
            <svg viewBox="0 0 24 24" className={icon}>
              <path d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM4 21a8 8 0 0 1 16 0" />
            </svg>
            게스트로 플레이
          </button>
          <div className="my-1 h-px bg-ink-100 dark:bg-ink-800" />
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setOpen(false);
              onSignOut();
            }}
            className={`${item} text-clay-600 dark:text-clay-400`}
          >
            <svg viewBox="0 0 24 24" className={`${icon} text-clay-500`}>
              <path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3M10 17l-5-5 5-5M5 12h11" />
            </svg>
            로그아웃
          </button>
        </div>
      )}
    </div>
  );
}
