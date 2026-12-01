"use client";

import { useGameStore } from "@/store/gameStore";
import { SetupForm } from "./SetupForm";
import { PlayScreen } from "./PlayScreen";
import { ReviewBoard } from "./ReviewBoard";
import { Leaderboard } from "./Leaderboard";
import { Logo } from "./Logo";
import { GameHeaderActions } from "./play/GameHeaderActions";
import { ResumeCard } from "./ResumeCard";
import { AuthBar } from "./AuthBar";
import { WelcomeScreen } from "./WelcomeScreen";
import Link from "next/link";
import { useEffect, useState } from "react";
import { signOut, useAuthUser } from "@/lib/supabase/auth";
import { readEntryChoice, writeEntryChoice, type EntryChoice } from "@/lib/entry";
import { useAccount } from "@/lib/useAccount";
import { CreateAccountCard } from "./account/CreateAccountCard";

export function GameApp() {
  const phase = useGameStore((s) => s.phase);
  const digitCount = useGameStore((s) => s.digitCount);
  const reset = useGameStore((s) => s.reset);
  const user = useAuthUser();
  const { me, setMe } = useAccount(user);
  // undefined = 아직 localStorage를 못 읽음 (서버 렌더 / 첫 렌더)
  const [choice, setChoice] = useState<EntryChoice | undefined>(undefined);

  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => setChoice(readEntryChoice()), []);

  const loggedIn = !!user && !user.isAnonymous;
  // 첫 화면: Google로 로그인하지 않았고, 이 브라우저에서 "익명으로 플레이"를 고른 적도 없으면
  const entry = user === undefined || choice === undefined ? "loading" : loggedIn || choice === "anon" ? "app" : "welcome";

  const chooseAnonymous = () => {
    writeEntryChoice("anon");
    setChoice("anon");
  };
  const backToWelcome = () => {
    writeEntryChoice(null);
    setChoice(null);
  };
  const handleSignOut = async () => {
    await signOut();
    backToWelcome();
  };
  // 로그아웃하고 바로 게스트로 이어서 플레이 (처음 화면을 거치지 않음)
  const switchToGuest = async () => {
    await signOut();
    chooseAnonymous();
  };

  if (entry === "loading" && phase === "setup") return <div className="min-h-dvh" />;
  if (entry === "welcome" && phase === "setup") {
    return (
      <div className="px-4">
        <WelcomeScreen onAnonymous={chooseAnonymous} />
      </div>
    );
  }

  return (
    <div className={`flex flex-col px-4 pb-16 ${phase === "playing" ? "gap-3 pt-3 sm:gap-5 sm:pt-6" : "gap-6 pt-6 sm:gap-8 sm:pt-10"}`}>
      {phase !== "playing" && (
        <div className="rise mx-auto -mb-2 flex w-full max-w-6xl sm:-mb-6">
          <AuthBar user={user ?? null} username={me?.username ?? null} onBack={backToWelcome} onSignOut={handleSignOut} onSwitchToGuest={switchToGuest} />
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
        {phase !== "playing" && (
          <p className="mt-2 text-base text-ink-500 dark:text-ink-400">찍지 말고, 힌트를 엮어서 숨겨진 숫자를 추리하세요.</p>
        )}
        {phase === "playing" && <GameHeaderActions />}
      </header>

      {/* Google로 처음 로그인했으면 계정 이름부터 정한다 */}
      {phase === "setup" && loggedIn && me && !me.isAnonymous && !me.username ? (
        <CreateAccountCard user={user!} onCreated={(username) => setMe({ ...me, username })} />
      ) : (
        <>
          {phase === "setup" && <ResumeCard />}
          {phase === "setup" && <SetupForm accountName={loggedIn ? me?.username ?? null : null} />}
        </>
      )}
      {phase === "playing" && <PlayScreen />}
      {phase === "won" && <ReviewBoard />}

      {phase !== "playing" && (
        <div className="mx-auto w-full max-w-md">
          <Leaderboard digitCount={phase === "setup" ? undefined : digitCount} />
        </div>
      )}

      {phase !== "playing" && (
        <footer className="text-center text-xs text-ink-400">
          <Link href="/privacy" className="underline-offset-2 hover:underline">
            개인정보처리방침
          </Link>
        </footer>
      )}
    </div>
  );
}
