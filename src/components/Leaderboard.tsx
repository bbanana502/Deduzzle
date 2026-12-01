"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { fetchLeaderboard } from "@/lib/api";

type Entry = { nickname: string; username: string | null; digit_count: number; score: number; finished_at: string };

export function Leaderboard({ digitCount }: { digitCount?: number }) {
  const [entries, setEntries] = useState<Entry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    fetchLeaderboard(digitCount)
      .then((res) => {
        if (active) setEntries(res.entries);
      })
      .catch(() => {
        if (active) setEntries([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [digitCount]);

  return (
    <div className="rounded-3xl border border-ink-200 bg-paper p-5 shadow-sm dark:border-ink-800 dark:bg-ink-900">
      <h2 className="mb-3 text-base font-bold text-ink-800 dark:text-ink-100">
        랭킹 {digitCount ? `(${digitCount}자리)` : "(전체)"}
      </h2>
      {loading ? (
        <p className="text-sm text-ink-400">불러오는 중...</p>
      ) : entries.length === 0 ? (
        <p className="text-sm text-ink-400">아직 기록이 없어요.</p>
      ) : (
        <ol className="flex flex-col gap-1.5 text-[15px]">
          {entries.map((e, i) => (
            <li key={i} className="flex justify-between">
              <span>
                {i + 1}.{" "}
                {e.username ? (
                  <Link href={`/u/${encodeURIComponent(e.username)}`} className="hover:text-sage-600 hover:underline">
                    {e.nickname}
                  </Link>
                ) : (
                  e.nickname
                )}{" "}
                <span className="text-ink-400">({e.digit_count}자리)</span>
              </span>
              <span className="font-semibold">{e.score}점</span>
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
