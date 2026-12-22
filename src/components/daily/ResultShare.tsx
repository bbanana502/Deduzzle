"use client";

import Link from "next/link";
import { useGameStore } from "@/store/gameStore";
import { HINT_LEVEL_LABEL } from "@/lib/entry";
import { dailyNumber, shareText } from "@/lib/daily";
import { Icon } from "../icons/Icon";
import { ShareButtons } from "./ShareButtons";

/** 정답 화면의 공유: 친구 도전 링크 · 인스타 스토리 (정답 숫자는 공유하지 않는다) */
export function ResultShare() {
  const s = useGameStore();
  if (!s.gameId || s.score === null) return null;
  const daily = s.dailyDay ? dailyNumber(s.dailyDay) : null;
  const attempts = s.review?.length ?? 0;
  // 정답을 맞힌 순간 finishedAt이 정해진다
  const timeMs = Math.max(0, s.finishedAt - s.startedAt);

  return (
    <section className="flex flex-col gap-3 rounded-3xl border border-ink-200 bg-paper p-5 shadow-sm dark:border-ink-800 dark:bg-ink-900">
      <div>
        <h2 className="flex items-center gap-2 text-base font-bold text-ink-800 dark:text-ink-100">
          <Icon name="target" className="h-4 w-4 text-clay-500" />
          {daily ? `오늘의 퍼즐 #${daily} 결과 공유` : "친구에게 도전장 보내기"}
        </h2>
        <p className="mt-0.5 text-xs text-ink-400">링크를 받은 친구가 똑같은 문제를 풀고 점수를 비교해요. 정답은 공유되지 않아요.</p>
      </div>
      <ShareButtons
        gameId={s.gameId}
        text={shareText({ daily, digits: s.digitCount, attempts, timeMs, score: s.score })}
        story={{
          daily,
          digits: s.digitCount,
          levelLabel: HINT_LEVEL_LABEL[s.hintLevel] ?? "",
          score: s.score,
          attempts,
          timeMs,
          extraHints: Math.max(0, s.hints.length - s.baseHintCount),
          nickname: s.nickname || "플레이어",
        }}
      />
      <div className="flex flex-wrap justify-center gap-x-4 gap-y-1 text-sm font-semibold">
        {daily && (
          <Link href="/daily" className="inline-flex items-center gap-1 text-sage-700 hover:underline dark:text-sage-300">
            오늘 순위 보기 <Icon name="arrowRight" className="h-3.5 w-3.5" />
          </Link>
        )}
        {s.customId && (
          <Link href={`/p/${s.customId}`} className="inline-flex items-center gap-1 text-sage-700 hover:underline dark:text-sage-300">
            이 문제 순위 보기 <Icon name="arrowRight" className="h-3.5 w-3.5" />
          </Link>
        )}
        {s.challengeOf && (
          <Link href={`/c/${s.challengeOf}`} className="inline-flex items-center gap-1 text-sage-700 hover:underline dark:text-sage-300">
            도전 결과 비교하기 <Icon name="arrowRight" className="h-3.5 w-3.5" />
          </Link>
        )}
      </div>
    </section>
  );
}
