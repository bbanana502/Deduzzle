"use client";

import { KindPicker } from "./variants/KindPicker";
import { useGameStore } from "@/store/gameStore";
import { SetupForm } from "./SetupForm";
import { PlayScreen } from "./PlayScreen";
import { ReviewBoard } from "./ReviewBoard";
import { Leaderboard } from "./Leaderboard";
import { Logo } from "./Logo";
import { GameHeaderActions } from "./play/GameHeaderActions";
import { ResumeCard } from "./ResumeCard";
import { AuthBar } from "./AuthBar";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { signOut, useAuthUser } from "@/lib/supabase/auth";
import { readEntryChoice, readLastSetup, writeEntryChoice, type EntryChoice, type LastSetup } from "@/lib/entry";
import { useAccount } from "@/lib/useAccount";
import { CreateAccountCard } from "./account/CreateAccountCard";
import { useRestoreAfterReload } from "@/lib/hooks/useRestoreAfterReload";
import { PlaySkeleton, SetupSkeleton } from "./feedback/skeletons";

export function GameApp() {
  const phase = useGameStore((s) => s.phase);
  const digitCount = useGameStore((s) => s.digitCount);
  const hintLevel = useGameStore((s) => s.hintLevel);
  const reset = useGameStore((s) => s.reset);
  const router = useRouter();
  const user = useAuthUser();
  const { me, setMe } = useAccount(user);
  // 새로고침했으면 풀던 판으로 바로 복원
  const restoring = useRestoreAfterReload();
  // undefined = 아직 localStorage를 못 읽음 (서버 렌더 / 첫 렌더)
  const [choice, setChoice] = useState<EntryChoice | undefined>(undefined);

  // 설정 화면의 랭킹 카드는 지난번에 고른 조건으로
  const [lastSetup, setLastSetup] = useState<LastSetup | null>(null);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setChoice(readEntryChoice());
    setLastSetup(readLastSetup());
  }, []);

  const loggedIn = !!user && !user.isAnonymous;
  // Google로 로그인하지 않았고 게스트로 시작한 적도 없으면 처음 화면(/)에서 고르게 한다
  const entry = user === undefined || choice === undefined ? "loading" : loggedIn || choice === "anon" ? "app" : "welcome";
  useEffect(() => {
    if (entry === "welcome" && phase === "setup") router.replace("/");
  }, [entry, phase, router]);

  const backToWelcome = () => router.push("/");
  const handleSignOut = async () => {
    await signOut();
    writeEntryChoice(null);
    router.push("/");
  };
  // 로그아웃하고 바로 게스트로 이어서 플레이 (처음 화면을 거치지 않음)
  const switchToGuest = async () => {
    await signOut();
    writeEntryChoice("anon");
    setChoice("anon");
  };

  if (restoring) return <PlaySkeleton />;
  if (entry !== "app" && phase === "setup") return <div className="min-h-dvh" />;

  // 계정 이름을 정하는 중: 이름 입력만 보여준다
  const naming = phase === "setup" && loggedIn && !!me && me.accountsReady && !me.username;

  return (
    <div className={`flex flex-col px-4 ${phase === "won" ? "pb-40" : "pb-16"} ${phase === "playing" ? "gap-3 pt-3 sm:gap-5 sm:pt-6" : "gap-6 pt-6 sm:gap-8 sm:pt-10"}`}>
      {phase !== "playing" && (
        <div className="rise mx-auto -mb-2 flex w-full max-w-6xl sm:-mb-6">
          <AuthBar user={user} username={me?.username ?? null} onBack={backToWelcome} onSignOut={handleSignOut} onSwitchToGuest={switchToGuest} />
        </div>
      )}
      <header className={phase === "playing" ? "mx-auto flex w-full max-w-6xl items-center" : "text-center"}>
        <button
          type="button"
          onClick={phase === "playing" ? undefined : reset}
          className={`inline-flex items-center gap-3 font-bold tracking-tight text-ink-900 dark:text-white ${
            phase === "playing" ? "cursor-default text-xl sm:text-2xl" : "text-3xl sm:text-4xl"
          }`}
        >
          <Logo size={phase === "playing" ? 30 : 48} className="shrink-0 rounded-xl shadow-sm" />
          Deduzzle
        </button>
        {phase === "playing" && <GameHeaderActions />}
      </header>

      {/* Google로 처음 로그인했으면 계정 이름부터 정한다 (이 화면에서는 리더보드를 보여주지 않는다) */}
      {phase === "setup" && loggedIn && me === undefined ? (
        // 계정 확인 전에는 설정 화면을 먼저 보여주지 않는다 (계정 만들기가 늦게 튀어나오지 않게)
        <SetupSkeleton />
      ) : naming ? (
        <CreateAccountCard user={user!} onCreated={(username) => setMe({ ...me, username })} />
      ) : (
        <>
          {phase === "setup" && (
            <div className="mx-auto w-full max-w-3xl">
              <p className="mb-2 text-sm font-bold text-ink-600 dark:text-ink-300">퍼즐 종류</p>
              <KindPicker active="number" />
            </div>
          )}
          {phase === "setup" && <ResumeCard />}
          {phase === "setup" && <SetupForm accountName={loggedIn ? me?.username ?? null : null} />}
        </>
      )}
      {phase === "playing" && <PlayScreen />}
      {phase === "won" && <ReviewBoard />}

      {phase !== "playing" && !naming && (
        <div className="mx-auto w-full max-w-md">
          <Leaderboard digitCount={phase === "setup" ? lastSetup?.digitCount ?? 5 : digitCount} level={phase === "setup" ? lastSetup?.hintAmount ?? "few" : hintLevel} />
        </div>
      )}

      {phase !== "playing" && (
        <footer className="text-center text-xs text-ink-400">
          <Link href="/privacy" className="underline-offset-2 hover:underline">
            개인정보처리방침
          </Link>
          <span className="mx-2">·</span>
          <Link href="/contact/new" className="underline-offset-2 hover:underline">
            문의하기
          </Link>
          {me?.isAdmin && (
            <>
              <span className="mx-2">·</span>
              <Link href="/admin" className="underline-offset-2 hover:underline">
                관리자
              </Link>
            </>
          )}
        </footer>
      )}
    </div>
  );
}
