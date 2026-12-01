"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { fetchLeaderboardFull, type LeaderboardEntry, type LeaderboardSort } from "@/lib/api";
import { MIN_DIGITS, MAX_DIGITS } from "@/lib/puzzle/constants";

const DIGITS = Array.from({ length: MAX_DIGITS - MIN_DIGITS + 1 }, (_, i) => MIN_DIGITS + i);
const SORTS: { value: LeaderboardSort; label: string; best: "asc" | "desc"; good: string; bad: string }[] = [
  { value: "score", label: "점수", best: "desc", good: "높은 순", bad: "낮은 순" },
  { value: "attempts", label: "시도 횟수", best: "asc", good: "적은 순", bad: "많은 순" },
  { value: "time", label: "걸린 시간", best: "asc", good: "빠른 순", bad: "느린 순" },
];

export function fmtDuration(ms: number) {
  const s = Math.round(ms / 1000);
  const m = Math.floor(s / 60);
  if (m >= 60) return `${Math.floor(m / 60)}시간 ${m % 60}분`;
  return m > 0 ? `${m}분 ${String(s % 60).padStart(2, "0")}초` : `${s}초`;
}

/** 리더보드: 자릿수로 거르고, 점수·시도 횟수·걸린 시간으로 정렬 (열 머리를 눌러도 정렬) */
export function LeaderboardView() {
  const [digitCount, setDigitCount] = useState<number | null>(null);
  const [sort, setSort] = useState<LeaderboardSort>("score");
  const [order, setOrder] = useState<"asc" | "desc">("desc");
  const [entries, setEntries] = useState<LeaderboardEntry[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let alive = true;
    fetchLeaderboardFull({ digitCount, sort, order })
      .then((r) => {
        if (!alive) return;
        setEntries(r.entries);
        setFailed(false);
      })
      .catch(() => alive && setFailed(true));
    return () => {
      alive = false;
    };
  }, [digitCount, sort, order]);

  /** 같은 기준을 다시 누르면 순서를 뒤집고, 다른 기준은 "좋은 기록이 위" 순서로 */
  const chooseSort = (value: LeaderboardSort) => {
    if (value === sort) setOrder((o) => (o === "asc" ? "desc" : "asc"));
    else {
      setSort(value);
      setOrder(SORTS.find((s) => s.value === value)!.best);
    }
  };
  const arrow = (value: LeaderboardSort) => (sort === value ? (order === "asc" ? "▲" : "▼") : "");
  const chip = (on: boolean) =>
    `h-10 rounded-full px-4 text-sm font-semibold transition active:scale-95 ${
      on ? "bg-sage-600 text-white shadow-sm" : "bg-ink-100 text-ink-600 hover:bg-ink-200 dark:bg-ink-800 dark:text-ink-300"
    }`;

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-3 rounded-3xl border border-ink-200 bg-paper p-4 shadow-sm sm:p-5 dark:border-ink-800 dark:bg-ink-900">
        <div className="flex flex-col gap-2">
          <span className="text-sm font-bold text-ink-700 dark:text-ink-200">정렬</span>
          <div className="flex flex-wrap gap-2">
            {SORTS.map((s) => (
              <button key={s.value} type="button" onClick={() => chooseSort(s.value)} aria-pressed={sort === s.value} className={chip(sort === s.value)}>
                {s.label}
                {sort === s.value && <span className="ml-1.5 text-xs">{order === s.best ? s.good : s.bad}</span>}
              </button>
            ))}
          </div>
        </div>
        <div className="flex flex-col gap-2">
          <span className="text-sm font-bold text-ink-700 dark:text-ink-200">자릿수</span>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => setDigitCount(null)} aria-pressed={digitCount === null} className={chip(digitCount === null)}>
              전체
            </button>
            {DIGITS.map((n) => (
              <button key={n} type="button" onClick={() => setDigitCount(n)} aria-pressed={digitCount === n} className={chip(digitCount === n)}>
                {n}자리
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="overflow-hidden rounded-3xl border border-ink-200 bg-paper shadow-sm dark:border-ink-800 dark:bg-ink-900">
        {failed ? (
          <p className="p-6 text-center text-sm text-clay-500">랭킹을 불러오지 못했어요.</p>
        ) : entries === null ? (
          <p className="p-6 text-center text-sm text-ink-400">불러오는 중...</p>
        ) : entries.length === 0 ? (
          <p className="p-6 text-center text-sm text-ink-400">아직 기록이 없어요.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[520px] text-left text-[15px]">
              <thead className="bg-ink-50 text-xs font-semibold text-ink-500 dark:bg-ink-800/60 dark:text-ink-400">
                <tr>
                  <th className="w-12 px-4 py-3 text-center">순위</th>
                  <th className="px-2 py-3">닉네임</th>
                  <th className="px-2 py-3">자릿수 · 모드</th>
                  {SORTS.map((s) => (
                    <th key={s.value} className="px-2 py-3 text-right last:pr-4">
                      <button type="button" onClick={() => chooseSort(s.value)} className={`font-semibold hover:text-sage-600 ${sort === s.value ? "text-sage-700 dark:text-sage-300" : ""}`}>
                        {s.label} {arrow(s.value)}
                      </button>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {entries.map((e, i) => (
                  <tr key={i} className="border-t border-ink-100 dark:border-ink-800">
                    <td className="px-4 py-3 text-center font-bold text-ink-500">
                      {i < 3 ? <span className={["text-mustard-500", "text-ink-400", "text-clay-400"][i]}>{i + 1}</span> : i + 1}
                    </td>
                    <td className="max-w-40 truncate px-2 py-3 font-semibold text-ink-800 dark:text-ink-100">
                      {e.username ? (
                        <Link href={`/u/${encodeURIComponent(e.username)}`} className="hover:text-sage-600 hover:underline">
                          {e.nickname}
                        </Link>
                      ) : (
                        e.nickname
                      )}
                    </td>
                    <td className="px-2 py-3 text-ink-500">
                      {e.digit_count}자리 · {e.difficulty === "easy" ? "Easy" : "Hard"}
                    </td>
                    <td className={`px-2 py-3 text-right tabular-nums ${sort === "score" ? "font-bold text-sage-700 dark:text-sage-300" : ""}`}>{e.score}점</td>
                    <td className={`px-2 py-3 text-right tabular-nums ${sort === "attempts" ? "font-bold text-sage-700 dark:text-sage-300" : ""}`}>{e.attempts}회</td>
                    <td className={`px-2 py-3 pr-4 text-right tabular-nums ${sort === "time" ? "font-bold text-sage-700 dark:text-sage-300" : ""}`}>{fmtDuration(e.time_ms)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
