"use client";

import { useEffect, useState } from "react";
import { useGameStore } from "@/store/gameStore";
import { requestHint, submitGuess } from "@/lib/api";
import { Board } from "./play/Board";
import { Keypad } from "./play/Keypad";
import { HintList } from "./play/HintList";
import { StatsBar } from "./play/StatsBar";
import { FeedbackLegend, FeedbackRow } from "./play/FeedbackRow";

export function PlayScreen() {
  const gameId = useGameStore((s) => s.gameId);
  const difficulty = useGameStore((s) => s.difficulty);
  const attempts = useGameStore((s) => s.attempts);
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
  const [extraHints, setExtraHints] = useState(0);

  async function handleHint() {
    if (!gameId) return;
    setHintLoading(true);
    setMessage(null);
    try {
      const res = await requestHint(gameId);
      addHint(res.text);
      setExtraHints((n) => n + 1);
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
      else if (e.key.toLowerCase() === "z") s.undo();
      else if (e.key === "Enter") handleSubmit();
      else return;
      e.preventDefault();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // handleSubmit은 매 렌더 새로 만들어지지만 내부에서 최신 상태를 getState()로 읽는다
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gameId, submitting]);

  const card = "rounded-3xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900";

  return (
    <div className="mx-auto grid w-full max-w-6xl gap-3 sm:gap-5 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start lg:gap-8">
      {/* 보드 (모바일: 힌트 다음, 데스크톱: 왼쪽 맨 위) */}
      <section className={`${card} order-2 p-3 sm:p-6 lg:order-none lg:col-start-1 lg:row-start-1 lg:p-8`}>
        <Board />
        <p
          className={`mt-2 text-center text-xs empty:hidden sm:mt-3 sm:min-h-5 sm:text-sm sm:empty:block ${
            message?.tone === "error" ? "text-red-500" : "text-slate-500 dark:text-slate-400"
          }`}
          aria-live="polite"
        >
          {message?.text ?? ""}
        </p>
      </section>

      {/* 컨트롤 패널 (데스크톱: 오른쪽 고정) */}
      <section className={`${card} order-3 flex flex-col gap-3 p-3 sm:gap-5 sm:p-6 lg:sticky lg:top-6 lg:order-none lg:col-start-2 lg:row-span-3 lg:row-start-1`}>
        <StatsBar extraHints={extraHints} />
        <Keypad
          onSubmit={handleSubmit}
          onHint={handleHint}
          submitting={submitting}
          hintLoading={hintLoading}
          noMoreHints={noMoreHints}
          extraHints={extraHints}
        />
        <p className="hidden text-center text-xs text-slate-400 lg:block">
          키보드: 숫자 · ← → 이동 · Backspace 지우기 · N 메모 · Enter 제출
        </p>
      </section>

      {/* 힌트 (모바일: 맨 위, 데스크톱: 보드 아래) */}
      <div className="order-1 lg:order-none lg:col-start-1 lg:row-start-2">
        <HintList />
      </div>

      {/* 기록 + 메모 */}
      <div className="order-4 flex flex-col gap-4 sm:gap-5 lg:order-none lg:col-start-1 lg:row-start-3">
        {attempts.length > 0 && (
          <section className={`${card} p-4 sm:p-5`}>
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

        <section className={`${card} p-4 sm:p-5`}>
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
            placeholder="예) 만 × 일 = 21 이니까 (7,3) 아니면 (3,7)..."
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
