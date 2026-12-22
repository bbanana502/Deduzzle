"use client";

import { useState } from "react";
import { useGameStore } from "@/store/gameStore";
import { revealCause } from "@/lib/api";
import { scoreRules } from "@/lib/puzzle/score";
import { useSubmitLock } from "@/lib/hooks/useSubmitLock";
import { FeedbackRow } from "./FeedbackRow";

/** 시도 기록: 틀린 시도마다 [원인 보기] (감점). 한 번 본 원인은 계속 보인다. */
export function AttemptLog({ className = "" }: { className?: string }) {
  const gameId = useGameStore((s) => s.gameId);
  const attempts = useGameStore((s) => s.attempts);
  const digitCount = useGameStore((s) => s.digitCount);
  const hintLevel = useGameStore((s) => s.hintLevel);
  const setAttemptCause = useGameStore((s) => s.setAttemptCause);
  const { run } = useSubmitLock();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const penalty = scoreRules(digitCount, hintLevel).causePct;

  if (attempts.length === 0) return null;

  const reveal = (id: string) =>
    run(async () => {
      if (!gameId) return;
      setBusyId(id);
      setError(null);
      try {
        const r = await revealCause(gameId, id);
        setAttemptCause(id, r.cause);
      } catch (e) {
        setError(e instanceof Error ? e.message : "원인을 불러오지 못했어요.");
      } finally {
        setBusyId(null);
      }
    });

  return (
    <section className={className}>
      <h2 className="mb-3 text-base font-bold text-ink-800 dark:text-ink-100">시도 기록</h2>
      <ul className="flex flex-col gap-2.5">
        {attempts.map((a, i) => (
          <li key={a.id ?? attempts.length - i} className="flex flex-col gap-1.5">
            <div className="flex items-center gap-3">
              <span className="w-5 text-right text-xs text-ink-400">{attempts.length - i}</span>
              <FeedbackRow guess={a.guess} feedback={a.feedback} />
              {!a.correct && a.id && !a.cause && (
                <button
                  type="button"
                  onClick={() => reveal(a.id!)}
                  disabled={busyId !== null}
                  className="ml-auto shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold text-clay-600 ring-1 ring-clay-200 transition hover:bg-clay-50 disabled:opacity-50 dark:text-clay-300 dark:ring-clay-800 dark:hover:bg-ink-800"
                >
                  {busyId === a.id ? "확인 중..." : `원인 보기 −${penalty}%`}
                </button>
              )}
            </div>
            {a.cause && (
              <p className="ml-8 rounded-xl bg-clay-50 px-3 py-2 text-xs leading-relaxed text-clay-700 dark:bg-clay-950/40 dark:text-clay-200">
                {a.cause}
              </p>
            )}
          </li>
        ))}
      </ul>
      {error && <p className="mt-2 text-xs text-clay-500">{error}</p>}
      <p className="mt-3 text-xs text-ink-400">
        원인 보기는 그 답이 어긋나는 힌트 하나를 알려줘요. 볼 때마다 점수가 {penalty}% 줄어요.
      </p>
    </section>
  );
}
