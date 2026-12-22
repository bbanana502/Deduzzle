"use client";

import { fmtScore } from "@/lib/puzzle/score";
import { useEffect, useState } from "react";
import Link from "next/link";
import { fetchLeaderboard, type HintAmount, type LeaderboardEntry } from "@/lib/api";
import { HINT_LEVEL_LABEL } from "@/lib/entry";
import { ListSkeleton } from "./feedback/skeletons";
import { ErrorPanel } from "./feedback/ErrorPanel";

/** 홈·결과 화면의 작은 랭킹 카드: 한 조건(자릿수 × 힌트 양)의 상위 5명 + 리더보드 보기 */
export function Leaderboard({ digitCount = 5, level = "few" }: { digitCount?: number; level?: HintAmount }) {
  const [entries, setEntries] = useState<LeaderboardEntry[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [retryTick, setRetryTick] = useState(0);

  useEffect(() => {
    let active = true;
    fetchLeaderboard({ digitCount, level })
      .then((res) => {
        if (!active) return;
        setEntries(res.entries.slice(0, 5));
        setFailed(false);
      })
      .catch(() => active && setFailed(true));
    return () => {
      active = false;
    };
  }, [digitCount, level, retryTick]);

  return (
    <div className="rounded-3xl border border-ink-200 bg-paper p-5 shadow-sm dark:border-ink-800 dark:bg-ink-900">
      <h2 className="mb-3 text-base font-bold text-ink-800 dark:text-ink-100">
        랭킹 <span className="text-sm font-medium text-ink-400">{digitCount}자리 · {HINT_LEVEL_LABEL[level]}</span>
      </h2>
      {failed ? (
        <ErrorPanel
          compact
          message="랭킹을 불러오지 못했어요."
          onRetry={() => {
            setFailed(false);
            setEntries(null);
            setRetryTick((t) => t + 1);
          }}
        />
      ) : entries === null ? (
        <ListSkeleton />
      ) : entries.length === 0 ? (
        <p className="text-sm text-ink-400">아직 기록이 없어요.</p>
      ) : (
        <ol className="flex flex-col gap-1.5 text-[15px]">
          {entries.map((e) => (
            <li key={e.rank} className="flex justify-between gap-3">
              <span className="truncate">
                {e.rank}.{" "}
                {e.username ? (
                  <Link href={`/u/${encodeURIComponent(e.username)}`} className="hover:text-sage-600 hover:underline">
                    {e.nickname}
                  </Link>
                ) : (
                  e.nickname
                )}
              </span>
              <span className="shrink-0 font-semibold tabular-nums">{fmtScore(e.score)}점</span>
            </li>
          ))}
        </ol>
      )}
      <Link
        href="/leaderboard"
        className="mt-4 flex h-12 items-center justify-center gap-2 rounded-2xl bg-sage-50 text-[15px] font-bold text-sage-700 ring-1 ring-sage-200 transition hover:bg-sage-100 dark:bg-sage-950/50 dark:text-sage-200 dark:ring-sage-800"
      >
        <svg viewBox="0 0 24 24" className="h-5 w-5 fill-none stroke-current stroke-2 [stroke-linecap:round] [stroke-linejoin:round]">
          <path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0V4ZM7 6H4a3 3 0 0 0 3 4M17 6h3a3 3 0 0 1-3 4" />
        </svg>
        리더보드 보기
      </Link>
    </div>
  );
}
