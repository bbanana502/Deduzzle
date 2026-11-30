"use client";

import { useEffect, useState } from "react";
import { useGameStore } from "@/store/gameStore";
import { requestHint, submitGuess } from "@/lib/api";
import { Board } from "./play/Board";
import { Keypad } from "./play/Keypad";
import { HintList } from "./play/HintList";
import { FeedbackLegend, FeedbackRow } from "./play/FeedbackRow";

export function PlayScreen() {
  const gameId = useGameStore((s) => s.gameId);
  const digitCount = useGameStore((s) => s.digitCount);
  const difficulty = useGameStore((s) => s.difficulty);
  const attempts = useGameStore((s) => s.attempts);
  const guess = useGameStore((s) => s.guess);
  const freeNotes = useGameStore((s) => s.freeNotes);
  const setFreeNotes = useGameStore((s) => s.setFreeNotes);
  const clearPencil = useGameStore((s) => s.clearPencil);
  const addHint = useGameStore((s) => s.addHint);
  const addAttempt = useGameStore((s) => s.addAttempt);
  const clearGuess = useGameStore((s) => s.clearGuess);
  const win = useGameStore((s) => s.win);
  const reset = useGameStore((s) => s.reset);

  const [hintLoading, setHintLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<{ tone: "error" | "info"; text: string } | null>(null);
  const [noMoreHints, setNoMoreHints] = useState(false);

  async function handleHint() {
    if (!gameId) return;
    setHintLoading(true);
    setMessage(null);
    try {
      const res = await requestHint(gameId);
      addHint(res.text);
    } catch (e) {
      if (e instanceof Error && e.message.includes("더 이상 제공할 힌트가 없습니다")) {
        setNoMoreHints(true);
      } else {
        setMessage({ tone: "error", text: e instanceof Error ? e.message : "힌트를 더 받을 수 없습니다." });
      }
    } finally {
      setHintLoading(false);
    }
  }

  async function handleSubmit() {
    const current = useGameStore.getState().guess;
    if (!gameId || submitting || current.some((d) => d === null)) return;
    const digits = current as number[];
    setSubmitting(true);
    setMessage(null);
    try {
      const res = await submitGuess(gameId, digits);
      addAttempt({ guess: digits, correct: res.correct, feedback: res.feedback });
      if (res.correct && res.score !== undefined && res.review) {
        win(res.score, res.review);
      } else {
        clearGuess();
        setMessage({ tone: "info", text: `${digits.join("")} 은(는) 정답이 아니에요.` });
      }
    } catch (e) {
      setMessage({ tone: "error", text: e instanceof Error ? e.message : "제출에 실패했습니다." });
    } finally {
      setSubmitting(false);
    }
  }

  // 키보드: 숫자 / Backspace / ←→ / Enter / N(메모 모드)
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLInputElement) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const s = useGameStore.getState();
      if (/^[0-9]$/.test(e.key)) s.inputDigit(Number(e.key));
      else if (e.key === "Backspace" || e.key === "Delete") s.erase();
      else if (e.key === "ArrowLeft") s.moveSelection(-1);
      else if (e.key === "ArrowRight") s.moveSelection(1);
      else if (e.key.toLowerCase() === "n") s.togglePencilMode();
      else if (e.key === "Enter") handleSubmit();
      else return;
      e.preventDefault();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // handleSubmit은 매 렌더 새로 만들어지지만 내부에서 최신 상태를 getState()로 읽는다
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gameId, submitting]);

  return (
    <div className="mx-auto grid w-full max-w-5xl gap-4 sm:gap-5 lg:grid-cols-[1fr_minmax(0,440px)] lg:items-start">
      {/* 모바일: 힌트(위, 내부 스크롤) → 보드 → 기록. 데스크톱: 왼쪽 힌트·기록, 오른쪽 보드 고정 */}
      <div className="lg:col-start-1 lg:row-start-1">
        <HintList />
      </div>

      <section className="flex flex-col gap-4 rounded-3xl border border-slate-200 bg-white p-4 shadow-sm sm:gap-5 sm:p-6 lg:sticky lg:top-6 lg:col-start-2 lg:row-span-2 lg:row-start-1 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between text-sm">
          <span className="rounded-full bg-slate-100 px-3 py-1 font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
            {digitCount}자리 · {difficulty === "easy" ? "이지" : "하드"}
          </span>
          <span className="text-slate-400">시도 {attempts.length}회</span>
        </div>

        <Board />

        <p
          className={`min-h-5 text-center text-sm ${
            message?.tone === "error" ? "text-red-500" : "text-slate-500 dark:text-slate-400"
          }`}
          aria-live="polite"
        >
          {message?.text ?? (guess.every((d) => d === null) ? "같은 숫자가 여러 번 나올 수도 있어요." : "")}
        </p>

        <Keypad
          onSubmit={handleSubmit}
          onHint={handleHint}
          submitting={submitting}
          hintLoading={hintLoading}
          noMoreHints={noMoreHints}
        />
        <p className="hidden text-center text-xs text-slate-400 sm:block">
          키보드: 숫자 · ← → 이동 · Backspace 지우기 · N 메모 · Enter 제출
        </p>
      </section>

      <div className="flex flex-col gap-4 sm:gap-5 lg:col-start-1 lg:row-start-2">

        {attempts.length > 0 && (
          <section className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="mb-3 text-base font-bold text-slate-800 dark:text-slate-100">시도 기록</h2>
            <ul className="flex flex-col gap-2">
              {attempts.map((a, i) => (
                <li key={attempts.length - i} className="flex items-center gap-3">
                  <span className="w-5 text-right text-xs text-slate-400">{attempts.length - i}</span>
                  <FeedbackRow guess={a.guess} feedback={a.feedback} />
                </li>
              ))}
            </ul>
            <div className="mt-3">
              {difficulty === "easy" ? (
                <FeedbackLegend />
              ) : (
                <p className="text-xs text-slate-400">하드모드는 어디가 틀렸는지 알려주지 않아요. 정답을 맞히면 전체 기록을 복기해 드려요.</p>
              )}
            </div>
          </section>
        )}

        <section className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-2 flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-800 dark:text-slate-100">자유 메모</h2>
            <button
              type="button"
              onClick={clearPencil}
              className="rounded-full px-3 py-1.5 text-sm font-medium text-indigo-600 hover:bg-indigo-50 dark:text-indigo-300 dark:hover:bg-slate-800"
            >
              칸 메모 모두 지우기
            </button>
          </div>
          <textarea
            value={freeNotes}
            onChange={(e) => setFreeNotes(e.target.value)}
            rows={4}
            placeholder="예) 천의 자리와 십의 자리 합이 7이고 둘 다 홀수 → (1,6)? 아니 (3,4)도 아니고..."
            className="w-full resize-y rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-[15px] text-slate-700 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          />
        </section>

        <button
          type="button"
          onClick={reset}
          className="self-center rounded-full px-4 py-2 text-sm font-medium text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800"
        >
          이 게임 그만두고 새로 시작
        </button>
      </div>
    </div>
  );
}
