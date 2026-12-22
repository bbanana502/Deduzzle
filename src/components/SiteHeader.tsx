"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { signOut, useAuthUser } from "@/lib/supabase/auth";
import { useAccount } from "@/lib/useAccount";
import { writeEntryChoice } from "@/lib/entry";
import { AccountMenu } from "./AuthBar";
import { GoogleMark } from "./auth/GoogleMark";
import { LoginNotice, useLoginFlow } from "./auth/useLoginFlow";
import { Logo } from "./Logo";

const NAV = [
  { href: "/play", label: "플레이" },
  { href: "/daily", label: "오늘의 퍼즐" },
  { href: "/puzzles", label: "문제 게시판" },
  { href: "/leaderboard", label: "리더보드" },
] as const;

/**
 * 보조 페이지 공통 상단바: 로고(처음 화면) · 주요 메뉴 · 내 계정(프로필 메뉴 / 로그인).
 * 어느 페이지에서든 내 프로필·친구·문의로 갈 수 있게 한다.
 */
export function SiteHeader() {
  const pathname = usePathname();
  const router = useRouter();
  const user = useAuthUser();
  const { me } = useAccount(user);
  const { busy, notice, clearNotice, login } = useLoginFlow();
  const loggedIn = !!user && !user.isAnonymous;

  const handleSignOut = async () => {
    await signOut();
    writeEntryChoice(null);
    router.push("/");
  };
  const switchToGuest = async () => {
    await signOut();
    writeEntryChoice("anon");
    router.push("/play");
  };
  const active = (href: string) => pathname === href || pathname.startsWith(`${href}/`);

  return (
    <header className="fade-up flex flex-col gap-3">
      <div className="flex items-center justify-between gap-3">
        <Link href="/" className="inline-flex shrink-0 items-center gap-2.5 text-xl font-bold tracking-tight text-ink-900 transition hover:opacity-80 sm:text-2xl dark:text-white">
          <Logo size={34} className="rounded-xl" />
          Deduzzle
        </Link>
        <nav aria-label="주요 메뉴" className="hidden items-center gap-1 md:flex">
          {NAV.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              aria-current={active(n.href) ? "page" : undefined}
              className={`relative rounded-full px-3.5 py-2 text-sm font-semibold transition ${active(n.href) ? "bg-ink-900 text-white dark:bg-ink-50 dark:text-ink-900" : "text-ink-500 hover:bg-ink-100 hover:text-ink-800 dark:text-ink-400 dark:hover:bg-ink-800 dark:hover:text-ink-100"}`}
            >
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="flex shrink-0 flex-col items-end gap-2">
          {user === undefined ? (
            <span aria-hidden className="h-11 w-28 animate-pulse rounded-full bg-ink-100 dark:bg-ink-800" />
          ) : loggedIn ? (
            <AccountMenu user={user} username={me?.username ?? null} busy={busy} onSwitchAccount={() => login(true, true)} onSwitchToGuest={switchToGuest} onSignOut={handleSignOut} />
          ) : (
            <button
              type="button"
              onClick={() => login()}
              disabled={busy}
              className="inline-flex h-11 items-center gap-2 rounded-full bg-paper px-4 text-sm font-semibold text-ink-700 shadow-sm ring-1 ring-ink-200 transition hover:bg-ink-50 active:scale-95 disabled:opacity-60 dark:bg-ink-900 dark:text-ink-200 dark:ring-ink-700"
            >
              <GoogleMark />
              {busy ? "이동 중..." : "로그인"}
            </button>
          )}
          <LoginNotice notice={notice} onClose={clearNotice} onUseExisting={() => login(true)} />
        </div>
      </div>
      {/* 좁은 화면: 메뉴를 한 줄 탭으로 */}
      <nav aria-label="주요 메뉴" className="-mx-4 flex gap-1.5 overflow-x-auto px-4 pb-0.5 md:hidden">
        {NAV.map((n) => (
          <Link
            key={n.href}
            href={n.href}
            aria-current={active(n.href) ? "page" : undefined}
            className={`shrink-0 rounded-full px-3.5 py-1.5 text-sm font-semibold transition ${active(n.href) ? "bg-ink-900 text-white dark:bg-ink-50 dark:text-ink-900" : "text-ink-500 ring-1 ring-ink-200 hover:bg-ink-50 dark:text-ink-400 dark:ring-ink-700 dark:hover:bg-ink-800"}`}
          >
            {n.label}
          </Link>
        ))}
      </nav>
    </header>
  );
}
