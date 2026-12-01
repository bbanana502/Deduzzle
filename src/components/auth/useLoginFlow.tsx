"use client";

import { useEffect, useState } from "react";
import { GoogleLoginUnavailable, signInWithGoogle } from "@/lib/supabase/auth";

export type LoginNoticeKind = "existing" | "failed" | "unavailable" | null;

/** Google 로그인 버튼 공통 로직: 진행 중 상태, 결과 안내(/auth/callback 의 ?login=...) */
export function useLoginFlow() {
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<LoginNoticeKind>(null);

  useEffect(() => {
    const login = new URLSearchParams(window.location.search).get("login");
    if (login === "existing" || login === "failed") {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setNotice(login);
      window.history.replaceState(null, "", window.location.pathname);
    }
  }, []);

  const login = async (forceSignIn = false, selectAccount = false, next?: string) => {
    setBusy(true);
    try {
      await signInWithGoogle({ forceSignIn, selectAccount, next });
      // 성공하면 Google 페이지로 이동하므로 busy를 풀지 않는다
    } catch (e) {
      setNotice(e instanceof GoogleLoginUnavailable ? "unavailable" : "failed");
      setBusy(false);
    }
  };

  return { busy, notice, clearNotice: () => setNotice(null), login };
}

export function LoginNotice({
  notice,
  onClose,
  onUseExisting,
  align = "right",
}: {
  notice: LoginNoticeKind;
  onClose: () => void;
  onUseExisting: () => void;
  align?: "right" | "center";
}) {
  if (!notice) return null;
  const text = align === "center" ? "text-center" : "text-right";
  if (notice === "existing") {
    return (
      <div className={`max-w-xs rounded-2xl bg-mustard-50 p-3 ${text} text-xs text-mustard-800 ring-1 ring-mustard-200 dark:bg-mustard-950/60 dark:text-mustard-200 dark:ring-mustard-800`}>
        이 Google 계정은 이미 다른 기록과 연결돼 있어요.
        <br />
        그 계정으로 로그인할까요?
        <span className={`mt-2 flex gap-2 ${align === "center" ? "justify-center" : "justify-end"}`}>
          <button type="button" onClick={onClose} className="px-2 py-1 font-medium">
            취소
          </button>
          <button type="button" onClick={onUseExisting} className="rounded-full bg-sage-600 px-3 py-1 font-semibold text-white">
            그 계정으로 로그인
          </button>
        </span>
      </div>
    );
  }
  return (
    <p className={`max-w-xs whitespace-pre-line ${text} text-xs ${notice === "failed" ? "text-clay-600 dark:text-clay-400" : "text-mustard-800 dark:text-mustard-200"}`}>
      {notice === "failed"
        ? "로그인하지 못했어요.\n잠시 후 다시 시도해 주세요."
        : "Google 로그인은 곧 열려요.\n지금은 로그인 없이도 바로 플레이할 수 있어요."}{" "}
      <button type="button" onClick={onClose} className="underline">
        닫기
      </button>
    </p>
  );
}
