"use client";

import { useEffect, useState } from "react";
import { useStartGame } from "@/lib/hooks/useStartGame";
import Link from "next/link";
import { useGameStore } from "@/store/gameStore";
import { HINT_LEVEL_LABEL } from "@/lib/entry";
import { FeedbackLegend, FeedbackRow } from "./play/FeedbackRow";
import { ReportCard } from "./ReportCard";
import { ResultShare } from "./daily/ResultShare";

/** 정답 화면: 성적표 + 복기. 아래쪽에 항상 보이는 [같은 설정으로 새 게임] [설정 바꾸기] 막대 */
export function ReviewBoard() {
  // 아래 고정 막대가 있는 동안 떠 있는 문의하기 버튼을 그 위로 올린다 (globals.css)
  useEffect(() => {
    document.body.dataset.bottomBar = "1";
    return () => {
      delete document.body.dataset.bottomBar;
    };
  }, []);
  const review = useGameStore((s) => s.review);
  const reset = useGameStore((s) => s.reset);
  const digitCount = useGameStore((s) => s.digitCount);
  const hintLevel = useGameStore((s) => s.hintLevel);
  const nickname = useGameStore((s) => s.nickname);
  const { pending: busy, start } = useStartGame();
  const [error, setError] = useState(false);

  // 방금과 같은 자릿수·힌트 양으로 바로 다음 판 (여러 번 눌러도 한 판만)
  async function again() {
    setError(false);
    try {
      if (await start({ digitCount, hintAmount: hintLevel, nickname: nickname || "플레이어" })) window.scrollTo({ top: 0 });
    } catch {
      setError(true);
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-5">
      <p className="text-center text-2xl font-bold text-ink-900 dark:text-white">정답이에요!</p>

      <ReportCard />

      <ResultShare />

      <section className="rounded-3xl border border-ink-200 bg-paper p-5 shadow-sm dark:border-ink-800 dark:bg-ink-900">
        <h2 className="mb-1 text-base font-bold text-ink-800 dark:text-ink-100">복기</h2>
        <p className="mb-4 text-sm text-ink-500 dark:text-ink-400">어디서 추리가 어긋났는지 칸별로 확인해 보세요.</p>
        <ol className="flex flex-col gap-2">
          {review?.map((r, i) => (
            <li key={i} className="flex items-center gap-3">
              <span className="w-5 text-right text-xs text-ink-400">{i + 1}</span>
              <FeedbackRow guess={r.guess} feedback={r.feedback} />
              {r.isCorrect && <span className="text-sm font-semibold text-sage-600 dark:text-sage-400">정답</span>}
            </li>
          ))}
        </ol>
        <div className="mt-4">
          <FeedbackLegend />
        </div>
      </section>

      {/* 스크롤해도 항상 보이는 다음 판 막대 */}
      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-ink-200 bg-background/90 px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur dark:border-ink-800">
        <div className="mx-auto flex w-full max-w-md flex-col gap-2">
          {error && <p className="text-center text-xs text-clay-500">게임을 시작하지 못했어요. 다시 눌러 주세요.</p>}
          <div className="grid grid-cols-[1fr_auto] gap-2">
            <button
              type="button"
              onClick={again}
              disabled={busy}
              className="flex h-14 flex-col items-center justify-center rounded-2xl bg-sage-600 text-white shadow-md transition hover:bg-sage-500 active:scale-[0.99] disabled:opacity-70"
            >
              <span className="text-base font-bold">{busy ? "퍼즐 만드는 중..." : "▶ 새 게임"}</span>
              {!busy && (
                <span className="text-[11px] font-medium text-white/80">
                  같은 설정 · {digitCount}자리 · {HINT_LEVEL_LABEL[hintLevel]}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => {
                reset();
                window.scrollTo({ top: 0 });
              }}
              className="h-14 rounded-2xl bg-paper px-4 text-sm font-bold text-ink-700 ring-1 ring-ink-200 transition hover:bg-ink-50 dark:bg-ink-900 dark:text-ink-200 dark:ring-ink-700"
            >
              설정 바꾸기
            </button>
          </div>
          <Link href="/" className="text-center text-xs font-medium text-ink-400 hover:text-ink-600">
            처음 화면으로
          </Link>
        </div>
      </div>
    </div>
  );
}
