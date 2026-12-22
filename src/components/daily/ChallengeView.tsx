"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { fetchChallenge, type ChallengeInfo, type ChallengeResult } from "@/lib/api";
import { HINT_LEVEL_LABEL } from "@/lib/entry";
import { fmtDuration } from "@/lib/account";
import { fmtScore } from "@/lib/puzzle/score";
import { Icon } from "../icons/Icon";
import { Skeleton } from "../feedback/Skeleton";
import { ErrorPanel } from "../feedback/ErrorPanel";
import { SameProblemStart } from "./SameProblemStart";
import { ShareButtons } from "./ShareButtons";

const card = "rounded-3xl border border-ink-200 bg-paper p-6 shadow-sm sm:p-8 dark:border-ink-800 dark:bg-ink-900";

function Score({ r, label, highlight }: { r: ChallengeResult; label: string; highlight?: boolean }) {
  return (
    <div className={`flex flex-col gap-1 rounded-2xl px-4 py-3 ${highlight ? "bg-sage-600 text-white" : "bg-ink-50 dark:bg-ink-800/60"}`}>
      <span className={`text-xs font-semibold ${highlight ? "text-white/80" : "text-ink-500"}`}>{label}</span>
      <span className="truncate text-sm font-bold">{r.nickname}</span>
      <span className="text-2xl font-bold tabular-nums">{fmtScore(r.score)}점</span>
      <span className={`text-xs ${highlight ? "text-white/80" : "text-ink-400"}`}>
        {r.timeMs !== null ? fmtDuration(r.timeMs) : "—"} · 시도 {r.attempts}회
      </span>
    </div>
  );
}

/** 친구 도전장: 친구의 기록 → 같은 문제 도전 → 끝나면 비교 */
export function ChallengeView({ id }: { id: string }) {
  const [c, setC] = useState<ChallengeInfo | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    let alive = true;
    fetchChallenge(id)
      .then((r) => alive && setC(r))
      .catch((e) => alive && setError(e instanceof Error ? e.message : "불러오지 못했어요."));
    return () => {
      alive = false;
    };
  }, [id, tick]);

  if (error) return <div className={card}><ErrorPanel message={error} onRetry={() => setTick((t) => t + 1)} /></div>;
  if (!c)
    return (
      <div className={`${card} flex flex-col gap-3`} role="status" aria-busy="true">
        <Skeleton className="h-6 w-48" />
        <Skeleton className="h-24" />
        <Skeleton className="h-14" />
      </div>
    );

  const o = c.owner;
  const won = c.me?.status === "won";
  const beat = won && (c.me!.score ?? 0) > (o.score ?? 0);

  return (
    <div className="flex flex-col gap-5">
      <section className={`${card} flex flex-col gap-5`}>
        <div>
          <p className="flex items-center gap-1.5 text-sm font-semibold text-clay-600 dark:text-clay-300">
            <Icon name="target" className="h-4 w-4" />
            {c.isOwner ? "내가 보낸 도전장" : "도전장이 왔어요"}
          </p>
          <h1 className="mt-1 text-2xl font-bold leading-snug text-ink-900 sm:text-3xl dark:text-ink-50">
            {c.isOwner ? "친구에게 이 링크를 보내 보세요" : `${o.nickname}님보다 잘 풀 수 있을까요?`}
          </h1>
          <p className="mt-1 text-sm text-ink-500">
            {c.dailyNumber ? `오늘의 퍼즐 #${c.dailyNumber} · ` : ""}
            {c.digitCount}자리 · {HINT_LEVEL_LABEL[c.hintLevel]} · 똑같은 문제예요
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <Score r={o} label={c.isOwner ? "내 기록" : "도전장 보낸 사람"} highlight={!won || !beat} />
          {won ? (
            <Score r={c.me!} label="내 기록" highlight={beat} />
          ) : (
            <div className="flex flex-col items-center justify-center gap-1 rounded-2xl border-2 border-dashed border-ink-200 px-4 py-3 text-center text-ink-400 dark:border-ink-700">
              <Icon name="question" className="h-6 w-6" />
              <span className="text-sm font-semibold">{c.isOwner ? "친구를 기다리는 중" : "내 차례"}</span>
            </div>
          )}
        </div>

        {won && (
          <p className={`rounded-2xl px-4 py-3 text-center font-bold ${beat ? "bg-sage-50 text-sage-800 dark:bg-sage-950/40 dark:text-sage-200" : "bg-ink-50 text-ink-600 dark:bg-ink-800/60 dark:text-ink-300"}`}>
            {beat ? "이겼어요! 친구에게 결과를 알려 주세요." : "아쉽게 졌어요. 다른 친구에게도 도전장을 보내 보세요."}
          </p>
        )}

        {c.isOwner || won ? (
          <ShareButtons gameId={c.isOwner ? id : c.me!.gameId} text={`Deduzzle 도전장\n${c.digitCount}자리 숫자 추리 퍼즐, 나보다 잘 풀 수 있을까?`} />
        ) : c.me ? (
          <Link href="/play" className="inline-flex h-14 items-center justify-center rounded-2xl bg-sage-600 font-bold text-white hover:bg-sage-500">
            이어서 풀기
          </Link>
        ) : (
          <SameProblemStart source={{ challengeOf: id }} label="같은 문제 도전하기" />
        )}
      </section>

      {c.challengers.length > 0 && (
        <section className={card}>
          <h2 className="mb-3 text-base font-bold text-ink-800 dark:text-ink-100">이 도전장의 결과</h2>
          <ol className="flex flex-col">
            {[{ ...o, gameId: id }, ...c.challengers]
              .sort((a, b) => (b.score ?? 0) - (a.score ?? 0))
              .map((r, i) => (
                <li key={r.gameId} className="flex items-center gap-3 border-t border-ink-100 py-2.5 first:border-t-0 dark:border-ink-800">
                  <span className="w-6 text-center font-bold text-ink-400">{i + 1}</span>
                  <span className="min-w-0 flex-1 truncate font-semibold text-ink-800 dark:text-ink-100">
                    {r.nickname}
                    {r.gameId === id && <span className="ml-1.5 rounded-md bg-clay-100 px-1.5 py-0.5 text-[11px] font-bold text-clay-700">도전장</span>}
                    {r.isMe && <span className="ml-1.5 rounded-md bg-mustard-200 px-1.5 py-0.5 text-[11px] font-bold text-mustard-800">나</span>}
                  </span>
                  <span className="text-xs tabular-nums text-ink-400">{r.timeMs !== null ? fmtDuration(r.timeMs) : "—"}</span>
                  <span className="w-20 text-right font-bold tabular-nums text-sage-700 dark:text-sage-300">{fmtScore(r.score)}</span>
                </li>
              ))}
          </ol>
        </section>
      )}
    </div>
  );
}
