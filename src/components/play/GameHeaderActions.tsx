"use client";

import { useEffect, useRef, useState } from "react";
import { useGameStore } from "@/store/gameStore";
import { flushSave, rememberActiveGame, useSaveStatus } from "@/store/autosave";
import { useSubmitLock } from "@/lib/hooks/useSubmitLock";

const icon = "h-5 w-5 fill-none stroke-current stroke-2 [stroke-linecap:round] [stroke-linejoin:round]";

/**
 * 게임 중 오른쪽 위: [자동 저장 상태] [나가기].
 * 입력·메모는 서버에 자동 저장되므로 따로 저장할 필요가 없다. 저장에 실패했을 때만 다시 시도 버튼이 되고,
 * 그 상태로 나가려 하면 한 번 묻는다.
 */
export function GameHeaderActions() {
  const reset = useGameStore((s) => s.reset);
  const status = useSaveStatus((s) => s.status);
  const [confirmExit, setConfirmExit] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const { pending: exiting, run } = useSubmitLock();

  useEffect(() => {
    const d = dialogRef.current;
    if (!d) return;
    if (confirmExit && !d.open) d.showModal();
    if (!confirmExit && d.open) d.close();
  }, [confirmExit]);

  // 저장에 실패한 상태면 새로고침·탭 닫기 전에 브라우저가 한 번 묻는다 (평소에는 떠날 때 자동으로 보낸다)
  useEffect(() => {
    if (status !== "error") return;
    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [status]);

  const leave = () => {
    setConfirmExit(false);
    rememberActiveGame(null);
    reset();
  };
  // 나가기 전에 마지막 상태를 저장하고, 실패하면 물어본다
  const exit = () =>
    run(async () => {
      if (await flushSave()) leave();
      else setConfirmExit(true);
    });

  const btn =
    "inline-flex h-11 items-center gap-2 rounded-full px-4 text-sm font-semibold transition active:scale-95 sm:h-12 sm:px-5 sm:text-base";

  return (
    <>
      <div className="ml-auto flex items-center gap-2">
        <button
          type="button"
          onClick={() => void flushSave()}
          disabled={status === "saving"}
          aria-live="polite"
          title={status === "error" ? "저장하지 못했어요. 눌러서 다시 시도" : "입력과 메모는 자동으로 저장돼요"}
          className={`${btn} ${
            status === "error"
              ? "bg-clay-100 text-clay-600 hover:bg-clay-200"
              : "bg-sage-100 text-sage-700 dark:bg-sage-900/60 dark:text-sage-300"
          }`}
        >
          {status === "error" ? (
            <svg viewBox="0 0 24 24" className={icon}>
              <path d="M21 12a9 9 0 1 1-3-6.7L21 8M21 3v5h-5" />
            </svg>
          ) : status === "saving" ? (
            <svg viewBox="0 0 24 24" className={`${icon} animate-spin`}>
              <path d="M21 12a9 9 0 1 1-9-9" />
            </svg>
          ) : (
            <svg viewBox="0 0 24 24" className={icon}>
              <path d="m5 12 5 5L20 7" />
            </svg>
          )}
          <span className="hidden sm:inline">{status === "error" ? "저장 실패 · 다시 시도" : status === "saving" ? "저장 중" : "자동 저장됨"}</span>
          <span className="sm:hidden">{status === "error" ? "다시 저장" : status === "saving" ? "저장 중" : "저장됨"}</span>
        </button>
        <button
          type="button"
          onClick={exit}
          disabled={exiting}
          className={`${btn} bg-ink-800 text-white hover:bg-ink-700 disabled:opacity-60 dark:bg-ink-100 dark:text-ink-900`}
        >
          <svg viewBox="0 0 24 24" className={icon}>
            <path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3M10 17l-5-5 5-5M5 12h11" />
          </svg>
          나가기
        </button>
      </div>

      <dialog
        ref={dialogRef}
        onClose={() => setConfirmExit(false)}
        className="m-auto w-[min(92vw,380px)] rounded-3xl bg-paper p-0 text-ink-800 shadow-2xl backdrop:bg-ink-900/50 dark:bg-ink-900 dark:text-ink-100"
      >
        <div className="flex flex-col gap-3 p-6">
          <h2 className="text-lg font-bold">마지막 변경을 저장하지 못했어요</h2>
          <p className="text-sm text-ink-500 dark:text-ink-400">
            인터넷 연결을 확인하고 다시 시도해 주세요.
            <br />
            그냥 나가도 마지막으로 저장된 상태부터 <b>이어하기</b>로 다시 풀 수 있어요.
          </p>
          <button
            type="button"
            onClick={() =>
              run(async () => {
                if (await flushSave()) leave();
              })
            }
            disabled={exiting}
            className="mt-2 h-14 rounded-2xl bg-sage-600 text-base font-semibold text-white hover:bg-sage-500 disabled:opacity-60"
          >
            {exiting ? "저장 중..." : "다시 저장하고 나가기"}
          </button>
          <button
            type="button"
            onClick={leave}
            className="h-14 rounded-2xl bg-ink-100 text-base font-semibold text-clay-600 hover:bg-ink-200 dark:bg-ink-800 dark:text-clay-400"
          >
            저장하지 않고 나가기
          </button>
          <button
            type="button"
            onClick={() => setConfirmExit(false)}
            className="h-12 rounded-2xl text-base font-medium text-ink-500 hover:bg-ink-50 dark:hover:bg-ink-800"
          >
            계속 풀기
          </button>
        </div>
      </dialog>
    </>
  );
}
