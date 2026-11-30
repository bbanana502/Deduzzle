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
import Link from "next/link";

export function GameApp() {
  const phase = useGameStore((s) => s.phase);
  const digitCount = useGameStore((s) => s.digitCount);
  const reset = useGameStore((s) => s.reset);

  return (
    <div className={`flex flex-col px-4 pb-16 ${phase === "playing" ? "gap-3 pt-3 sm:gap-5 sm:pt-6" : "gap-6 pt-6 sm:gap-8 sm:pt-10"}`}>
      {phase !== "playing" && (
        <div className="mx-auto -mb-2 flex w-full max-w-6xl justify-end sm:-mb-6">
          <AuthBar />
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

      {phase === "setup" && <ResumeCard />}
      {phase === "setup" && <SetupForm />}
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
