import type { Metadata } from "next";
import Link from "next/link";
import { Logo } from "@/components/Logo";
import { LeaderboardView } from "@/components/LeaderboardView";

export const metadata: Metadata = {
  title: "리더보드 · Deduzzle",
  description: "Deduzzle 랭킹을 점수, 시도 횟수, 걸린 시간별로 볼 수 있어요.",
};

export default function LeaderboardPage() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 py-8 sm:py-12">
      <div className="flex items-center justify-between gap-3">
        <Link href="/" className="inline-flex items-center gap-3 text-2xl font-bold tracking-tight text-ink-900 dark:text-white">
          <Logo size={36} className="rounded-xl" />
          Deduzzle
        </Link>
        <Link
          href="/"
          className="rounded-full px-4 py-2 text-sm font-semibold text-sage-700 ring-1 ring-ink-200 transition hover:bg-ink-50 dark:text-sage-300 dark:ring-ink-700 dark:hover:bg-ink-800"
        >
          ‹ 게임으로
        </Link>
      </div>
      <h1 className="text-3xl font-bold text-ink-900 dark:text-ink-50">리더보드</h1>
      <LeaderboardView />
    </main>
  );
}
