"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuthUser } from "@/lib/supabase/auth";
import { useAccount } from "@/lib/useAccount";
import { CreateAccountCard } from "./CreateAccountCard";
import { GoogleMark } from "../auth/GoogleMark";
import { LoginNotice, useLoginFlow } from "../auth/useLoginFlow";
import { ProfileSkeleton } from "../feedback/skeletons";

/** /me: 계정이 있으면 내 프로필로, 이름이 없으면 계정 만들기, 게스트면 로그인 안내 */
export function MyAccount() {
  const router = useRouter();
  const user = useAuthUser();
  const { me } = useAccount(user);
  const { busy, notice, clearNotice, login } = useLoginFlow();

  // 로그인 직후 계정 만들기로 왔으면(?next=) 다 만든 뒤 원래 가려던 곳으로, 아니면 내 프로필로
  const goNext = (username: string) => {
    const next = new URLSearchParams(window.location.search).get("next");
    router.replace(next && next.startsWith("/") && !next.startsWith("//") ? next : `/u/${encodeURIComponent(username)}`);
  };

  useEffect(() => {
    if (me?.username) goNext(me.username);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [me?.username]);

  if (user === undefined || me === undefined || me?.username) {
    return <ProfileSkeleton />;
  }
  if (user && !user.isAnonymous) {
    return <CreateAccountCard user={user} onCreated={goNext} />;
  }
  return (
    <div className="mx-auto flex w-full max-w-md flex-col items-center gap-4 rounded-3xl border border-ink-200 bg-paper p-8 text-center shadow-sm dark:border-ink-800 dark:bg-ink-900">
      <h2 className="text-xl font-bold text-ink-900 dark:text-ink-50">내 프로필은 로그인하면 볼 수 있어요</h2>
      <p className="text-sm leading-relaxed text-ink-500 dark:text-ink-400">
        로그인하면 푼 기록과 점수가 프로필에 쌓이고 리더보드에도 올라가요.
        <br />
        게스트로 푼 기록도 그대로 옮겨져요.
      </p>
      <button
        type="button"
        onClick={() => login()}
        disabled={busy}
        className="inline-flex h-12 items-center gap-2 rounded-full bg-paper px-6 font-bold text-ink-800 shadow-sm ring-1 ring-ink-200 transition hover:-translate-y-0.5 hover:shadow-md disabled:opacity-60 dark:bg-ink-900 dark:text-ink-100 dark:ring-ink-700"
      >
        <GoogleMark />
        {busy ? "이동 중..." : "Google로 로그인"}
      </button>
      <LoginNotice notice={notice} onClose={clearNotice} onUseExisting={() => login(true)} align="center" />
    </div>
  );
}
