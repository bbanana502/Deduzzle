"use client";

import { fmtScore } from "@/lib/puzzle/score";
import { useEffect, useState } from "react";
import Link from "next/link";
import { fetchLeaderboard, type HintAmount, type LeaderboardEntry, type LeaderboardResponse, type LeaderboardSort } from "@/lib/api";
import { MIN_DIGITS, MAX_DIGITS } from "@/lib/puzzle/constants";
import { fmtDuration } from "@/lib/account";
import { TableSkeleton } from "./feedback/skeletons";
import { SlowNotice } from "./feedback/Skeleton";
import { ErrorPanel } from "./feedback/ErrorPanel";

export const DIGITS = Array.from({ length: MAX_DIGITS - MIN_DIGITS + 1 }, (_, i) => MIN_DIGITS + i);
export const LEVELS: { value: HintAmount | "all"; label: string }[] = [
  { value: "all", label: "전체" },
  { value: "few", label: "힌트 적음" },
  { value: "normal", label: "힌트 적당함" },
  { value: "many", label: "힌트 많음" },
];
export const SORTS: { value: LeaderboardSort; label: string; rule: string }[] = [
  { value: "score", label: "점수", rule: "점수가 높은 순 · 같으면 더 빨리 푼 사람이 위" },
  { value: "time", label: "걸린 시간", rule: "빨리 푼 순 · 같으면 점수가 높은 사람이 위" },
  { value: "attempts", label: "시도 횟수", rule: "적게 시도한 순 · 같으면 더 빨리 푼 사람이 위" },
];

export function Chips<T extends string | number>({ items, value, onChange }: { items: { value: T; label: string }[]; value: T; onChange: (v: T) => void }) {
  return (
    <div className="flex flex-wrap gap-2">
      {items.map((it) => (
        <button
          key={String(it.value)}
          type="button"
          onClick={() => onChange(it.value)}
          aria-pressed={value === it.value}
          className={`h-10 rounded-full px-4 text-sm font-semibold transition active:scale-95 ${
            value === it.value ? "bg-sage-600 text-white shadow-sm" : "bg-ink-100 text-ink-600 hover:bg-ink-200 dark:bg-ink-800 dark:text-ink-300"
          }`}
        >
          {it.label}
        </button>
      ))}
    </div>
  );
}

export const MEDAL = ["text-mustard-500", "text-ink-400", "text-clay-400"];

export const LEVEL_SHORT: Record<HintAmount, string> = { few: "적음", normal: "적당함", many: "많음" };

function Row({ e, sort, gap, showCondition }: { e: LeaderboardEntry; sort: LeaderboardSort; gap?: boolean; showCondition: boolean }) {
  const hi = (k: LeaderboardSort) => (sort === k ? "font-bold text-sage-700 dark:text-sage-300" : "text-ink-600 dark:text-ink-300");
  return (
    <tr className={`${gap ? "border-t-4 border-double" : "border-t"} border-ink-100 dark:border-ink-800 ${e.isMe ? "bg-mustard-50/80 dark:bg-mustard-950/40" : ""}`}>
      <td className={`px-4 py-3 text-center font-bold ${e.rank <= 3 ? MEDAL[e.rank - 1] : "text-ink-500"}`}>{e.rank}</td>
      <td className="max-w-44 truncate px-2 py-3 font-semibold text-ink-800 dark:text-ink-100">
        {e.username ? (
          <Link href={`/u/${encodeURIComponent(e.username)}`} className="hover:text-sage-600 hover:underline">
            {e.nickname}
          </Link>
        ) : (
          e.nickname
        )}
        {e.isMe && <span className="ml-1.5 rounded-md bg-mustard-200 px-1.5 py-0.5 text-[11px] font-bold text-mustard-800">나</span>}
      </td>
      {showCondition && (
        <td className="whitespace-nowrap px-2 py-3 text-xs text-ink-500 dark:text-ink-400">
          {e.digit_count}자리 · 힌트 {LEVEL_SHORT[e.hint_level] ?? "적음"}
        </td>
      )}
      <td className={`px-2 py-3 text-right tabular-nums ${hi("score")}`}>{fmtScore(e.score)}점</td>
      <td className={`px-2 py-3 text-right tabular-nums ${hi("time")}`}>{fmtDuration(e.time_ms)}</td>
      <td className={`px-2 py-3 text-right tabular-nums ${hi("attempts")}`}>{e.attempts}회</td>
      <td className="px-2 py-3 pr-4 text-right tabular-nums text-ink-500">{e.extra_hints}개</td>
    </tr>
  );
}

/**
 * 리더보드: 점수 공식이 모든 조건에 같아서 기본은 전체(자릿수·힌트 양 섞어서) 순위. 조건별로 좁혀 볼 수도 있다.
 * 기본은 플레이어마다 가장 좋은 기록 하나, 로그인했으면 내 순위를 강조(100위 밖이면 맨 아래에 따로).
 */
export function LeaderboardView() {
  // 0 = 전체 자릿수
  const [digitCount, setDigitCount] = useState(0);
  const [level, setLevel] = useState<HintAmount | "all">("all");
  const showCondition = digitCount === 0 || level === "all";
  const [sort, setSort] = useState<LeaderboardSort>("score");
  const [bestOnly, setBestOnly] = useState(true);
  const [data, setData] = useState<LeaderboardResponse | null>(null);
  const [failed, setFailed] = useState<string | null>(null);
  const [retryTick, setRetryTick] = useState(0);

  useEffect(() => {
    let alive = true;
    fetchLeaderboard({ digitCount, level, sort, bestOnly, full: true })
      .then((r) => {
        if (!alive) return;
        setData(r);
        setFailed(null);
      })
      .catch((e) => alive && setFailed(e instanceof Error ? e.message : "랭킹을 불러오지 못했어요."));
    return () => {
      alive = false;
    };
  }, [digitCount, level, sort, bestOnly, retryTick]);

  const retry = () => {
    setFailed(null);
    setData(null);
    setRetryTick((t) => t + 1);
  };

  const meOutside = data?.me && !data.entries.some((e) => e.isMe) ? data.me : null;

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-4 rounded-3xl border border-ink-200 bg-paper p-4 shadow-sm sm:p-5 dark:border-ink-800 dark:bg-ink-900">
        <div className="flex flex-col gap-2">
          <span className="text-sm font-bold text-ink-700 dark:text-ink-200">자릿수</span>
          <Chips items={[{ value: 0, label: "전체" }, ...DIGITS.map((n) => ({ value: n, label: `${n}자리` }))]} value={digitCount} onChange={setDigitCount} />
        </div>
        <div className="flex flex-col gap-2">
          <span className="text-sm font-bold text-ink-700 dark:text-ink-200">힌트 양</span>
          <Chips items={LEVELS} value={level} onChange={setLevel} />
        </div>
        <div className="flex flex-col gap-2">
          <span className="text-sm font-bold text-ink-700 dark:text-ink-200">순위 기준</span>
          <Chips items={SORTS} value={sort} onChange={setSort} />
          <p className="text-xs text-ink-500 dark:text-ink-400">{SORTS.find((s) => s.value === sort)!.rule}</p>
        </div>
        <label className="flex cursor-pointer items-center gap-2 text-sm text-ink-600 dark:text-ink-300">
          <input type="checkbox" checked={bestOnly} onChange={(e) => setBestOnly(e.target.checked)} className="h-4 w-4 accent-sage-600" />
          플레이어마다 가장 좋은 기록 하나만
        </label>
      </div>

      <div className="overflow-hidden rounded-3xl border border-ink-200 bg-paper shadow-sm dark:border-ink-800 dark:bg-ink-900">
        <div className="flex items-baseline justify-between px-5 pb-1 pt-4">
          <h2 className="text-base font-bold text-ink-800 dark:text-ink-100">
            {digitCount ? `${digitCount}자리` : "전체 자릿수"} · {level === "all" ? "전체 힌트 양" : LEVELS.find((l) => l.value === level)!.label}
          </h2>
          {data && <span className="text-xs text-ink-400">{data.total}{bestOnly ? "명" : "판"}</span>}
        </div>
        {data && !data.levelSupported && <p className="px-5 text-xs text-clay-500">힌트 양 구분은 준비 중이라 지금은 모든 기록을 함께 보여줘요.</p>}
        {failed ? (
          <ErrorPanel message={`랭킹을 불러오지 못했어요.\n${failed}`} onRetry={retry} />
        ) : data === null ? (
          <div role="status" aria-busy="true" aria-label="랭킹 불러오는 중" className="pb-4">
            <TableSkeleton />
            <SlowNotice />
          </div>
        ) : data.entries.length === 0 ? (
          <p className="p-6 text-center text-sm text-ink-400">아직 이 조건의 기록이 없어요.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-[15px]">
              <thead className="text-xs font-semibold text-ink-500 dark:text-ink-400">
                <tr>
                  <th className="w-14 px-4 py-2 text-center">순위</th>
                  <th className="px-2 py-2">닉네임</th>
                  {showCondition && <th className="px-2 py-2">조건</th>}
                  <th className="px-2 py-2 text-right">점수</th>
                  <th className="px-2 py-2 text-right">걸린 시간</th>
                  <th className="px-2 py-2 text-right">시도</th>
                  <th className="px-2 py-2 pr-4 text-right">추가 힌트</th>
                </tr>
                
              </thead>
              <tbody>
                {data.entries.map((e) => (
                  <Row key={`${e.rank}-${e.finished_at}`} e={e} sort={sort} showCondition={showCondition} />
                ))}
                {meOutside && <Row e={meOutside} sort={sort} gap showCondition={showCondition} />}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
