"use client";

import { useEffect, useState } from "react";
import { useSubmitLock } from "@/lib/hooks/useSubmitLock";
import { ApiError } from "@/lib/api";
import { rememberActiveGame, useAutosave } from "@/store/autosave";
import { useWarm } from "@/lib/useWarm";
import { FirstGameGuide } from "./play/FirstGameGuide";
import { useGameStore } from "@/store/gameStore";
import { giveUpGame, requestHint, submitGuess } from "@/lib/api";
import { GaveUpPanel, GiveUpButton } from "./play/GiveUp";
import { Board } from "./play/Board";
import { Keypad } from "./play/Keypad";
import { HintList } from "./play/HintList";
import { ScoreRules, StatsBar } from "./play/StatsBar";
import { FreeMemo } from "./play/FreeMemo";
import { HintMenu } from "./play/HintMenu";
import type { AskQuery } from "@/lib/puzzle/ask";
import { AttemptLog } from "./play/AttemptLog";

export function PlayScreen() {
  const gameId = useGameStore((s) => s.gameId);
  const addHint = useGameStore((s) => s.addHint);
  const addAttempt = useGameStore((s) => s.addAttempt);
  const clearGuess = useGameStore((s) => s.clearGuess);
  const win = useGameStore((s) => s.win);
  const reset = useGameStore((s) => s.reset);
  // 포기하면 정답 (점수 없음)
  const [gaveUp, setGaveUp] = useState<number[] | null>(null);
  const { pending: givingUp, run: runGiveUp } = useSubmitLock();

  // 제출·힌트는 각각 잠근다: 빠르게 여러 번 눌러도 요청은 한 번 (서버도 한 번만 반영하도록 다시 막는다)
  const { pending: hintLoading, run: runHint } = useSubmitLock();
  const { pending: submitting, run: runSubmit } = useSubmitLock();
  const [message, setMessage] = useState<{
    tone: "error" | "info";
    text: string;
  } | null>(null);
  const [noMoreHints, setNoMoreHints] = useState(false);
  const [hintOpen, setHintOpen] = useState(false);
  // 추가 힌트 수는 저장/이어하기 후에도 맞도록 힌트 목록에서 계산한다
  const extraHints = useGameStore((s) => s.hints.length - s.baseHintCount);

  // 푸는 동안 작은 화면에서는 떠 있는 버튼을 숨긴다 (globals.css)
  useEffect(() => {
    document.body.dataset.playing = "1";
    return () => {
      delete document.body.dataset.playing;
    };
  }, []);

  // 정답 확인 서버 예열 (첫 제출이 느려지지 않게)
  useWarm(gameId ? `/api/games/${gameId}/guess` : null);
  // 입력·메모를 서버에 자동 저장 (새로고침해도 그대로)
  useAutosave();

  /** 같은 요청이 이미 처리됐다는 409는 오류가 아니라 안내로 */
  const showError = (e: unknown, fallback: string) =>
    setMessage(
      e instanceof ApiError && e.status === 409
        ? { tone: "info", text: "이미 처리된 요청이에요." }
        : { tone: "error", text: e instanceof Error ? e.message : fallback }
    );

  /** query가 없으면 랜덤 힌트, 있으면 조건 질문 */
  async function handleHint(query?: AskQuery) {
    if (!gameId) return;
    await runHint(async () => {
      setMessage(null);
      try {
        const res = await requestHint(gameId, query);
        addHint(res.text);
        setHintOpen(false);
        if (query) {
          setMessage({
            tone: "info",
            text: `${res.truth ? "참이에요." : "거짓이에요."}\n힌트 목록에 추가했어요.`,
          });
        }
      } catch (e) {
        if (e instanceof Error && e.message.includes("더 이상 제공할 힌트가 없습니다")) setNoMoreHints(true);
        else showError(e, "힌트를 더 받을 수 없습니다.");
      }
    });
  }

  const handleGiveUp = () =>
    runGiveUp(async () => {
      if (!gameId) return;
      try {
        const { answer } = await giveUpGame(gameId);
        rememberActiveGame(null);
        setGaveUp(answer);
      } catch (e) {
        showError(e, "포기하지 못했어요.");
      }
    });

  async function handleSubmit() {
    const current = useGameStore.getState().guess;
    if (!gameId || current.some((d) => d === null)) return;
    const digits = current as number[];
    await runSubmit(async () => {
      setMessage(null);
      try {
        const res = await submitGuess(gameId, digits);
        addAttempt({ id: res.attemptId, guess: digits, correct: res.correct, feedback: res.feedback });
        if (res.correct && res.score !== undefined && res.review) {
          rememberActiveGame(null);
          win(res.score, res.review);
        } else {
          clearGuess();
          setMessage({ tone: "info", text: `${digits.join("")} 은(는) 정답이 아니에요.` });
        }
      } catch (e) {
        showError(e, "제출에 실패했습니다.");
      }
    });
  }


  // 키보드: 숫자 / Backspace / ←→ / Enter / N(메모 모드)
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLInputElement
      )
        return;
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
  }, [gameId]);

  const card =
    "rounded-3xl border border-ink-200 bg-paper shadow-sm dark:border-ink-800 dark:bg-ink-900";

  return (
    <>
      {gaveUp && <GaveUpPanel answer={gaveUp} onNew={reset} />}
      <div className="mx-auto grid w-full max-w-6xl gap-3 sm:gap-5 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start lg:gap-8">
        {/* 보드 (모바일: 힌트 다음, 데스크톱: 왼쪽 맨 위) */}
        <section
          className={`${card} order-3 p-3 sm:p-6 lg:order-none lg:col-start-1 lg:row-start-1 lg:p-8`}
        >
          <Board />
          <p
            className={`mt-2 whitespace-pre-line text-center text-xs empty:hidden sm:mt-3 sm:min-h-5 sm:text-sm sm:empty:block ${
              message?.tone === "error"
                ? "text-clay-500"
                : "text-ink-500 dark:text-ink-400"
            }`}
            aria-live="polite"
          >
            {message?.text ?? ""}
          </p>
        </section>

        {/* 컨트롤 패널 (데스크톱: 오른쪽 고정) */}
        <section
          className={`${card} order-4 flex flex-col gap-3 p-3 sm:gap-5 sm:p-6 lg:sticky lg:top-6 lg:order-none lg:col-start-2 lg:row-span-4 lg:row-start-1`}
        >
          <StatsBar />
          <Keypad
            onSubmit={handleSubmit}
            onHint={() => setHintOpen((o) => !o)}
            submitting={submitting}
            hintLoading={hintLoading}
            extraHints={extraHints}
            hintOpen={hintOpen}
            hintPanel={
              hintOpen && (
                <HintMenu
                  loading={hintLoading}
                  noMoreHints={noMoreHints}
                  onRandom={() => handleHint()}
                  onAsk={(q) => handleHint(q)}
                  onClose={() => setHintOpen(false)}
                />
              )
            }
          />
          <ScoreRules />
          <div className="flex flex-wrap items-center justify-center gap-2">
            <FirstGameGuide />
            <GiveUpButton onConfirm={handleGiveUp} busy={givingUp} />
          </div>
          <p className="hidden text-center text-xs text-ink-400 lg:block">
            키보드: 숫자 · ← → 이동 · Backspace 숫자 삭제 · N 숫자 메모 · Enter
            제출
          </p>
        </section>

        {/* 자유 메모 (힌트보다 위) */}
        <FreeMemo className="order-1 lg:order-none lg:col-start-1 lg:row-start-2" />

        {/* 힌트 (데스크톱: 메모 아래) */}
        <div className="order-2 lg:order-none lg:col-start-1 lg:row-start-3">
          <HintList />
        </div>

        {/* 시도 기록 */}
        <div className="order-5 flex flex-col gap-4 sm:gap-5 empty:hidden lg:order-none lg:col-start-1 lg:row-start-4">
          <AttemptLog className={`${card} p-4 sm:p-5`} />
        </div>
      </div>
    </>
  );
}
