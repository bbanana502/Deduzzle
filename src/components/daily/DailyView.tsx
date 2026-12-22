"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { fetchDaily, type DailyInfo } from "@/lib/api";
import { HINT_LEVEL_LABEL } from "@/lib/entry";
import { fmtDuration } from "@/lib/account";
import { fmtScore } from "@/lib/puzzle/score";
import { MEDAL } from "../LeaderboardView";
import { Icon } from "../icons/Icon";
import { Skeleton } from "../feedback/Skeleton";
import { ErrorPanel } from "../feedback/ErrorPanel";
import { SameProblemStart } from "./SameProblemStart";

const card = "rounded-3xl border border-ink-200 bg-paper p-6 shadow-sm sm:p-8 dark:border-ink-800 dark:bg-ink-900";

/** 남은 시간: 다음 퍼즐(한국 시간 자정)까지 */
function untilMidnight() {
  const now = new Date();
  const kst = new Date(now.getTime() + 9 * 3_600_000);
  const next = Date.UTC(kst.getUTCFullYear(), kst.getUTCMonth(), kst.getUTCDate() + 1) - 9 * 3_600_000;
  const m = Math.max(0, Math.floor((next - now.getTime()) / 60_000));
  return `${Math.floor(m / 60)}시간 ${m % 60}분`;
}

/** 오늘의 퍼즐: 모두가 같은 문제. 시작하기 · 내 결과 · 오늘 순위 */
export function DailyView() {
  const [d, setD] = useState<DailyInfo | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    let alive = true;
    fetchDaily()
      .then((r) => alive && setD(r))
      .catch((e) => alive && setError(e instanceof Error ? e.message : "불러오지 못했어요."));
    return () => {
      alive = false;
    };
  }, [tick]);

  if (error) return <div className={card}><ErrorPanel message={error} onRetry={() => setTick((t) => t + 1)} /></div>;
  if (!d)
    return (
      <div className={`${card} flex flex-col gap-3`} role="status" aria-busy="true">
        <Skeleton className="h-6 w-40" />
        <Skeleton className="h-10 w-2/3" />
        <Skeleton className="h-14" />
      </div>
    );
  if (!d.ready) return <div className={card}><p className="text-center text-ink-500">오늘의 퍼즐을 준비 중이에요.</p></div>;

  const date = new Date(`${d.day}T00:00:00+09:00`).toLocaleDateString("ko-KR", { month: "long", day: "numeric", weekday: "short" });
  const solvedByMe = d.me?.status === "won";

  return (
    <div className="flex flex-col gap-5">
      <section className={`${card} relative overflow-hidden`}>
        <div className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-sage-100/70 dark:bg-sage-900/30" />
        <p className="flex items-center gap-1.5 text-sm font-semibold text-sage-700 dark:text-sage-300">
          <Icon name="calendar" className="h-4 w-4" />
          {date}
        </p>
        <h1 className="mt-1 text-3xl font-bold tracking-tight text-ink-900 dark:text-ink-50">오늘의 퍼즐 #{d.number}</h1>
        <p className="mt-1 text-sm text-ink-500">
          모두가 같은 문제를 풀어요 · {d.digitCount}자리 · {HINT_LEVEL_LABEL[d.hintLevel]} · 하루 한 번
        </p>

        <div className="mt-5 grid grid-cols-3 gap-2.5">
          {[
            ["도전", `${d.players}명`],
            ["성공", `${d.solved}명`],
            ["다음 퍼즐", untilMidnight()],
          ].map(([k, v]) => (
            <div key={k} className="rounded-2xl bg-ink-50 px-3 py-2.5 dark:bg-ink-800/60">
              <p className="text-xs font-semibold text-ink-500">{k}</p>
              <p className="text-lg font-bold tabular-nums text-ink-800 dark:text-ink-100">{v}</p>
            </div>
          ))}
        </div>

        <div className="mt-5">
          {solvedByMe ? (
            <div className="flex flex-col gap-3 rounded-2xl bg-sage-50 p-4 dark:bg-sage-950/40">
              <p className="flex items-center gap-2 font-bold text-sage-800 dark:text-sage-200">
                <Icon name="trophy" className="h-5 w-5" />
                오늘 퍼즐을 풀었어요 · {fmtScore(d.me!.score)}점 · {d.me!.rank}위
              </p>
              <div className="flex flex-wrap gap-2">
                <Link href={`/g/${d.me!.gameId}`} className="rounded-full px-4 py-2 text-sm font-semibold text-sage-700 ring-1 ring-sage-300 hover:bg-white dark:text-sage-200 dark:ring-sage-700">
                  내 풀이 보기
                </Link>
                <Link href={`/c/${d.me!.gameId}`} className="rounded-full bg-sage-600 px-4 py-2 text-sm font-semibold text-white hover:bg-sage-500">
                  친구에게 도전장 보내기
                </Link>
              </div>
            </div>
          ) : (
            <SameProblemStart source={{ daily: true }} label={d.me?.status === "playing" ? "이어서 풀기" : "오늘의 퍼즐 풀기"} />
          )}
        </div>
      </section>

      <section className={card}>
        <h2 className="mb-1 text-base font-bold text-ink-800 dark:text-ink-100">오늘 순위</h2>
        <p className="mb-4 text-xs text-ink-400">점수가 높은 순 · 같으면 더 빨리 푼 사람이 위 · 한국 시간 자정에 새 퍼즐</p>
        {d.top.length === 0 ? (
          <p className="py-6 text-center text-sm text-ink-400">아직 푼 사람이 없어요. 첫 번째가 되어 보세요!</p>
        ) : (
          <ol className="flex flex-col">
            {d.top.map((e) => (
              <li key={e.rank} className={`flex items-center gap-3 border-t border-ink-100 py-2.5 first:border-t-0 dark:border-ink-800 ${e.isMe ? "-mx-3 rounded-xl bg-mustard-50/80 px-3 dark:bg-mustard-950/30" : ""}`}>
                <span className={`w-6 text-center font-bold ${e.rank <= 3 ? MEDAL[e.rank - 1] : "text-ink-400"}`}>{e.rank}</span>
                <span className="min-w-0 flex-1 truncate font-semibold text-ink-800 dark:text-ink-100">
                  {e.username ? <Link href={`/u/${encodeURIComponent(e.username)}`} className="hover:underline">{e.nickname}</Link> : e.nickname}
                  {e.isMe && <span className="ml-1.5 rounded-md bg-mustard-200 px-1.5 py-0.5 text-[11px] font-bold text-mustard-800">나</span>}
                </span>
                <span className="text-xs tabular-nums text-ink-400">{fmtDuration(e.timeMs)} · 시도 {e.attempts}회</span>
                <span className="w-20 text-right font-bold tabular-nums text-sage-700 dark:text-sage-300">{fmtScore(e.score)}</span>
              </li>
            ))}
          </ol>
        )}
      </section>
    </div>
  );
}
