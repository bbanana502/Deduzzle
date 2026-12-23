"use client";

import { guestName } from "@/lib/guestName";
import { useLoginFlow } from "../auth/useLoginFlow";
import type { AuthUser } from "@/lib/supabase/auth";

/** 게스트는 닉네임 대신 guest+번호로 기록된다는 안내 (+ Google로 로그인하면 내 이름으로) */
export function GuestNameNote({ user, compact = false }: { user: AuthUser | null | undefined; compact?: boolean }) {
  const { busy, login } = useLoginFlow();
  if (!user?.isAnonymous) return null;
  return (
    <div className={`flex items-center justify-between gap-3 rounded-2xl bg-ink-50 dark:bg-ink-800/60 ${compact ? "px-3.5 py-2.5" : "px-4 py-3"}`}>
      <div className="min-w-0">
        <p className="text-xs font-semibold text-ink-500 dark:text-ink-400">게스트로 기록돼요</p>
        <p className={`truncate font-bold text-ink-800 dark:text-ink-100 ${compact ? "text-base" : "text-lg"}`}>{guestName(user.id)}</p>
      </div>
      <button
        type="button"
        onClick={() => login(false, false, window.location.pathname + window.location.search)}
        disabled={busy}
        className="shrink-0 rounded-full px-3 py-1.5 text-sm font-semibold text-sage-700 hover:bg-sage-100 disabled:opacity-60 dark:text-sage-300 dark:hover:bg-sage-900"
      >
        {busy ? "이동 중..." : "Google로 내 이름 쓰기"}
      </button>
    </div>
  );
}
