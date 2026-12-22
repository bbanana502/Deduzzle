"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { fetchPuzzle, type PuzzleInfo } from "@/lib/api";
import { HINT_LEVEL_LABEL } from "@/lib/entry";
import { fmtDuration } from "@/lib/account";
import { fmtScore } from "@/lib/puzzle/score";
import { MEDAL } from "../LeaderboardView";
import { Icon } from "../icons/Icon";
import { Skeleton } from "../feedback/Skeleton";
import { ErrorPanel } from "../feedback/ErrorPanel";
import { SameProblemStart } from "../daily/SameProblemStart";
import { ShareButtons } from "../daily/ShareButtons";

const card = "rounded-3xl border border-ink-200 bg-paper p-6 shadow-sm sm:p-8 dark:border-ink-800 dark:bg-ink-900";

/** 만든 문제: 제목·출제자·한마디 → 도전하기 / (출제자) 공유 → 푼 사람 순위 */
export function PuzzleView({ id }: { id: string }) {
  const [p, setP] = useState<PuzzleInfo | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [tick, setTick] = useState(0);
  const [fresh, setFresh] = useState(false);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setFresh(new URLSearchParams(window.location.search).get("new") === "1");
    let alive = true;
    fetchPuzzle(id)
      .then((r) => alive && setP(r))
      .catch((e) => alive && setError(e instanceof Error ? e.message : "불러오지 못했어요."));
    return () => {
      alive = false;
    };
  }, [id, tick]);

  if (error) return <div className={card}><ErrorPanel message={error} onRetry={() => setTick((t) => t + 1)} /></div>;
  if (!p)
    return (
      <div className={`${card} flex flex-col gap-3`} role="status" aria-busy="true">
        <Skeleton className="h-6 w-40" />
        <Skeleton className="h-9 w-2/3" />
        <Skeleton className="h-14" />
      </div>
    );

  const solved = p.me?.status === "won";
  const shareText = `Deduzzle 문제: ${p.title}\n${p.creatorName}님이 낸 ${p.digitCount}자리 숫자 추리 퍼즐, 풀 수 있을까?`;

  return (
    <div className="flex flex-col gap-5">
      {fresh && p.isCreator && (
        <div role="status" className="flex items-center gap-2 rounded-2xl bg-sage-50 px-4 py-3 text-sm font-semibold text-sage-800 dark:bg-sage-950/40 dark:text-sage-200">
          <Icon name="check" className="h-4 w-4" strokeWidth={2.5} />
          문제를 만들었어요! 힌트 {p.hintCount}개만으로 답이 하나로 정해져요. 아래 버튼으로 친구에게 보내 보세요.
        </div>
      )}
      <section className={`${card} flex flex-col gap-5`}>
        <div>
          <p className="flex items-center gap-1.5 text-sm font-semibold text-clay-600 dark:text-clay-300">
            <Icon name="sparkle" className="h-4 w-4" />
            {p.creatorName}님이 낸 문제
          </p>
          <h1 className="mt-1 text-2xl font-bold leading-snug text-ink-900 sm:text-3xl dark:text-ink-50">{p.title}</h1>
          <p className="mt-1 text-sm text-ink-500">
            {p.digitCount}자리 · {HINT_LEVEL_LABEL[p.hintLevel]} · 힌트 {p.hintCount}개 · 도전 {p.players}명 · 성공 {p.solved}명
          </p>
        </div>
        {p.message && <p className="whitespace-pre-wrap rounded-2xl bg-ink-50 px-4 py-3 text-[15px] leading-relaxed text-ink-700 dark:bg-ink-800/60 dark:text-ink-200">“{p.message}”</p>}

        {p.isCreator ? (
          <ShareButtons gameId={p.id} path={`/p/${p.id}`} text={shareText} />
        ) : solved ? (
          <div className="flex flex-col gap-3 rounded-2xl bg-sage-50 p-4 dark:bg-sage-950/40">
            <p className="flex items-center gap-2 font-bold text-sage-800 dark:text-sage-200">
              <Icon name="trophy" className="h-5 w-5" />
              풀었어요 · {fmtScore(p.me!.score)}점
            </p>
            <div className="flex flex-wrap gap-2">
              <Link href={`/g/${p.me!.gameId}`} className="rounded-full px-4 py-2 text-sm font-semibold text-sage-700 ring-1 ring-sage-300 hover:bg-white dark:text-sage-200 dark:ring-sage-700">
                내 풀이 보기
              </Link>
              <Link href="/make" className="rounded-full bg-sage-600 px-4 py-2 text-sm font-semibold text-white hover:bg-sage-500">
                나도 문제 만들기
              </Link>
            </div>
          </div>
        ) : p.me ? (
          <Link href="/play" className="inline-flex h-14 items-center justify-center rounded-2xl bg-sage-600 font-bold text-white hover:bg-sage-500">
            이어서 풀기
          </Link>
        ) : (
          <SameProblemStart source={{ customId: p.id }} label="이 문제 풀기" />
        )}
      </section>

      <section className={card}>
        <h2 className="mb-1 text-base font-bold text-ink-800 dark:text-ink-100">푼 사람 순위</h2>
        <p className="mb-3 text-xs text-ink-400">점수가 높은 순 · 같으면 더 빨리 푼 사람이 위</p>
        {p.top.length === 0 ? (
          <p className="py-6 text-center text-sm text-ink-400">{p.isCreator ? "아직 푼 사람이 없어요. 링크를 보내 보세요!" : "아직 푼 사람이 없어요. 첫 번째가 되어 보세요!"}</p>
        ) : (
          <ol className="flex flex-col">
            {p.top.map((e) => (
              <li key={e.gameId} className={`flex items-center gap-3 border-t border-ink-100 py-2.5 first:border-t-0 dark:border-ink-800 ${e.isMe ? "-mx-3 rounded-xl bg-mustard-50/80 px-3 dark:bg-mustard-950/30" : ""}`}>
                <span className={`w-6 text-center font-bold ${e.rank <= 3 ? MEDAL[e.rank - 1] : "text-ink-400"}`}>{e.rank}</span>
                <span className="min-w-0 flex-1 truncate font-semibold text-ink-800 dark:text-ink-100">
                  {e.nickname}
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
