"use client";

import { useEffect, useState } from "react";
import { GoogleLoginUnavailable, signInWithGoogle, signOut, useAuthUser } from "@/lib/supabase/auth";

function GoogleMark() {
  return (
    <svg viewBox="0 0 48 48" className="h-5 w-5" aria-hidden>
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3 0 5.8 1.1 7.9 3l5.7-5.7C34.1 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5Z" />
      <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3 0 5.8 1.1 7.9 3l5.7-5.7C34.1 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7Z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44Z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5Z" />
    </svg>
  );
}

/** 시작 화면 오른쪽 위: Google 로그인 / 로그인한 사용자 + 로그아웃 */
export function AuthBar() {
  const user = useAuthUser();
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<"existing" | "failed" | "unavailable" | null>(null);

  // /auth/callback 이 ?login=... 으로 돌려보낸 결과를 한 번 보여주고 주소창은 정리한다
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const login = params.get("login");
    if (login === "existing" || login === "failed") {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setNotice(login);
      window.history.replaceState(null, "", window.location.pathname);
    }
  }, []);

  const login = async (forceSignIn = false) => {
    setBusy(true);
    try {
      await signInWithGoogle({ forceSignIn });
    } catch (e) {
      setNotice(e instanceof GoogleLoginUnavailable ? "unavailable" : "failed");
      setBusy(false);
    }
  };

  if (user === undefined) return <div className="h-11" />;

  const loggedIn = user && !user.isAnonymous;

  return (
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
          <span className="max-w-[9rem] truncate text-sm font-semibold text-ink-700 dark:text-ink-200">
            {user.name ?? user.email}
          </span>
          <button
            type="button"
            onClick={() => signOut()}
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

      {notice === "existing" && (
        <div className="max-w-xs rounded-2xl bg-mustard-50 p-3 text-right text-xs text-mustard-800 ring-1 ring-mustard-200 dark:bg-mustard-950/60 dark:text-mustard-200 dark:ring-mustard-800">
          이 Google 계정은 이미 다른 기록과 연결돼 있어요. 그 계정으로 로그인할까요?
          <span className="mt-2 flex justify-end gap-2">
            <button type="button" onClick={() => setNotice(null)} className="px-2 py-1 font-medium">
              취소
            </button>
            <button type="button" onClick={() => login(true)} className="rounded-full bg-sage-600 px-3 py-1 font-semibold text-white">
              그 계정으로 로그인
            </button>
          </span>
        </div>
      )}
      {notice === "unavailable" && (
        <p className="max-w-xs text-right text-xs text-mustard-800 dark:text-mustard-200">
          Google 로그인은 곧 열려요. 지금은 로그인 없이도 바로 플레이할 수 있어요.{" "}
          <button type="button" onClick={() => setNotice(null)} className="underline">
            닫기
          </button>
        </p>
      )}
      {notice === "failed" && (
        <p className="text-xs text-clay-600 dark:text-clay-400">
          로그인하지 못했어요. 잠시 후 다시 시도해 주세요.{" "}
          <button type="button" onClick={() => setNotice(null)} className="underline">
            닫기
          </button>
        </p>
      )}
    </div>
  );
}
