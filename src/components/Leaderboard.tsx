"use client";

import { useEffect, useState } from "react";
import { fetchLeaderboard } from "@/lib/api";

type Entry = { nickname: string; digit_count: number; score: number; finished_at: string };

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
                {i + 1}. {e.nickname}{" "}
                <span className="text-ink-400">({e.digit_count}자리)</span>
              </span>
              <span className="font-semibold">{e.score}점</span>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
