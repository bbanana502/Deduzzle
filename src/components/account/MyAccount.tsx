"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { useAuthUser } from "@/lib/supabase/auth";
import { useAccount } from "@/lib/useAccount";
import { CreateAccountCard } from "./CreateAccountCard";
import { GoogleMark } from "../auth/GoogleMark";
import { LoginNotice, useLoginFlow } from "../auth/useLoginFlow";
import { ProfileSkeleton } from "../feedback/skeletons";

/** /me: 계정이 있으면 내 프로필로, 이름이 없으면 계정 만들기, 게스트면 바로 Google 로그인 */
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
  // 게스트: 안내 화면 없이 바로 Google 로그인으로 (로그인하면 이 페이지로 돌아와 프로필을 보여준다)
  return <GuestRedirect busy={busy} notice={notice} clearNotice={clearNotice} login={() => login(false, false, "/me")} useExisting={() => login(true, false, "/me")} />;
}

function GuestRedirect({
  busy,
  notice,
  clearNotice,
  login,
  useExisting,
}: {
  busy: boolean;
  notice: ReturnType<typeof useLoginFlow>["notice"];
  clearNotice: () => void;
  login: () => void;
  useExisting: () => void;
}) {
  const started = useRef(false);
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    login();
  }, [login]);

  return (
    <div className="mx-auto flex w-full max-w-md flex-col items-center gap-3 py-16 text-center">
      <GoogleMark className="h-8 w-8" />
      {notice ? (
        <>
          <LoginNotice notice={notice} onClose={clearNotice} onUseExisting={useExisting} align="center" />
          <button type="button" onClick={login} disabled={busy} className="text-sm font-semibold text-sage-700 hover:underline disabled:opacity-60 dark:text-sage-300">
            다시 시도
          </button>
        </>
      ) : (
        <p className="text-sm text-ink-500 dark:text-ink-400">Google 로그인으로 이동 중...</p>
      )}
    </div>
  );
}
