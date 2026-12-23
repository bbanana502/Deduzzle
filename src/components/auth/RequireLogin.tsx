"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useAuthUser } from "@/lib/supabase/auth";
import { ensureSession } from "@/lib/supabase/ensureSession";
import { readEntryChoice, writeEntryChoice, type EntryChoice } from "@/lib/entry";
import { GoogleMark } from "./GoogleMark";
import { LoginNotice, useLoginFlow } from "./useLoginFlow";
import { Skeleton } from "../feedback/Skeleton";
import { Logo } from "../Logo";

/**
 * 문제 풀기·게시판 등은 로그인부터: Google로 로그인했거나 "게스트로 시작"을 고른 사람만 내용을 본다.
 * 둘 다 아니면 로그인 카드를 보여주고, 고르면 이 페이지에 그대로 머문다.
 */
export function RequireLogin({ children, what = "이용하" }: { children: ReactNode; what?: string }) {
  const user = useAuthUser();
  const [choice, setChoice] = useState<EntryChoice | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);
  const [guestBusy, setGuestBusy] = useState(false);
  const { busy, notice, clearNotice, login } = useLoginFlow();

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setChoice(readEntryChoice());
  }, []);

  const loggedIn = !!user && !user.isAnonymous;
  const guest = choice === "anon";

  // 게스트를 골랐는데 세션이 없으면(쿠키 삭제 등) 게스트 세션을 다시 만든다
  useEffect(() => {
    if (guest && user === null) ensureSession().catch(() => setError("게스트로 시작하지 못했어요. 새로고침해 주세요."));
  }, [guest, user]);

  if (user === undefined || choice === undefined || (guest && user === null && !error)) {
    return (
      <div className="flex flex-col gap-3" role="status" aria-busy="true">
        <Skeleton className="h-9 w-2/3" />
        <Skeleton className="h-40" />
      </div>
    );
  }
  if (loggedIn || (guest && user)) return <>{children}</>;

  const startGuest = async () => {
    setGuestBusy(true);
    setError(null);
    try {
      await ensureSession();
      writeEntryChoice("anon");
      setChoice("anon");
    } catch {
      setError("게스트로 시작하지 못했어요. 잠시 후 다시 해 주세요.");
    } finally {
      setGuestBusy(false);
    }
  };

  return (
    <section className="fade-up mx-auto flex w-full max-w-md flex-col items-center gap-6 rounded-3xl border border-ink-200 bg-paper px-6 py-10 text-center shadow-sm sm:px-10 dark:border-ink-800 dark:bg-ink-900">
      <Logo size={56} className="rounded-2xl shadow-sm" />
      <div>
        <h1 className="text-2xl font-bold text-ink-900 dark:text-ink-50">로그인하고 시작해요</h1>
        <p className="mt-2 text-[15px] leading-relaxed text-ink-500">
          {what}려면 먼저 로그인해 주세요.
          <br />
          게스트로도 바로 시작할 수 있어요.
        </p>
      </div>
      <div className="flex w-full flex-col gap-2.5">
        <button
          type="button"
          onClick={() => login(false, false, window.location.pathname + window.location.search)}
          disabled={busy}
          className="inline-flex h-14 items-center justify-center gap-2.5 rounded-2xl bg-paper text-base font-bold text-ink-800 shadow-sm ring-1 ring-ink-200 transition hover:bg-ink-50 active:scale-[0.99] disabled:opacity-60 dark:bg-ink-950 dark:text-ink-100 dark:ring-ink-700 dark:hover:bg-ink-800"
        >
          <GoogleMark />
          {busy ? "이동 중..." : "Google로 로그인"}
        </button>
        <button
          type="button"
          onClick={startGuest}
          disabled={guestBusy}
          className="h-14 rounded-2xl bg-sage-600 text-base font-bold text-white shadow-sm transition hover:bg-sage-500 active:scale-[0.99] disabled:opacity-60"
        >
          {guestBusy ? "준비 중..." : "게스트로 시작하기"}
        </button>
      </div>
      <ul className="w-full space-y-1 rounded-2xl bg-ink-50 px-4 py-3 text-left text-xs leading-relaxed text-ink-500 dark:bg-ink-800/60 dark:text-ink-400">
        <li>Google 로그인: 기록이 계정에 남고, 내 이름으로 순위에 올라요.</li>
        <li>게스트: guest 번호로 기록되고, 이 브라우저에서만 이어져요.</li>
      </ul>
      {error && <p className="text-sm text-clay-600">{error}</p>}
      <LoginNotice notice={notice} onClose={clearNotice} onUseExisting={() => login(true)} align="center" />
    </section>
  );
}
