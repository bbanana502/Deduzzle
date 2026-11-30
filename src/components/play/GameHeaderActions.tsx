"use client";

import { useEffect, useRef, useState } from "react";
import { useGameStore } from "@/store/gameStore";

const icon = "h-5 w-5 fill-none stroke-current stroke-2 [stroke-linecap:round] [stroke-linejoin:round]";

/** 게임 중 오른쪽 위: [저장] [나가기] + 나가기 확인 창 */
export function GameHeaderActions() {
  const saveGame = useGameStore((s) => s.saveGame);
  const discardSaved = useGameStore((s) => s.discardSaved);
  const reset = useGameStore((s) => s.reset);
  const [saved, setSaved] = useState<"idle" | "ok" | "fail">("idle");
  const [confirmExit, setConfirmExit] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    if (saved === "idle") return;
    const id = setTimeout(() => setSaved("idle"), 2000);
    return () => clearTimeout(id);
  }, [saved]);

  useEffect(() => {
    const d = dialogRef.current;
    if (!d) return;
    if (confirmExit && !d.open) d.showModal();
    if (!confirmExit && d.open) d.close();
  }, [confirmExit]);

  const save = () => setSaved(saveGame() ? "ok" : "fail");
  const exit = (keep: boolean) => {
    if (keep) saveGame();
    else discardSaved();
    setConfirmExit(false);
    reset();
  };

  const btn =
    "inline-flex h-11 items-center gap-2 rounded-full px-4 text-sm font-semibold transition active:scale-95 sm:h-12 sm:px-5 sm:text-base";

  return (
    <>
      <div className="ml-auto flex items-center gap-2">
        <button
          type="button"
          onClick={save}
          className={`${btn} ${
            saved === "ok"
              ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/60 dark:text-emerald-300"
              : saved === "fail"
                ? "bg-red-100 text-red-600"
                : "bg-white text-slate-700 shadow-sm ring-1 ring-slate-200 hover:bg-slate-50 dark:bg-slate-900 dark:text-slate-200 dark:ring-slate-700"
          }`}
        >
          {saved === "ok" ? (
            <svg viewBox="0 0 24 24" className={icon}>
              <path d="m5 12 5 5L20 7" />
            </svg>
          ) : (
            <svg viewBox="0 0 24 24" className={icon}>
              <path d="M5 3h11l3 3v13a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V3ZM8 3v5h7V3M8 21v-7h8v7" />
            </svg>
          )}
          {saved === "ok" ? "저장됨" : saved === "fail" ? "저장 실패" : "저장"}
        </button>
        <button
          type="button"
          onClick={() => setConfirmExit(true)}
          className={`${btn} bg-slate-800 text-white hover:bg-slate-700 dark:bg-slate-100 dark:text-slate-900`}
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
        className="m-auto w-[min(92vw,380px)] rounded-3xl bg-white p-0 text-slate-800 shadow-2xl backdrop:bg-slate-900/50 dark:bg-slate-900 dark:text-slate-100"
      >
        <div className="flex flex-col gap-3 p-6">
          <h2 className="text-lg font-bold">게임에서 나갈까요?</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            저장하면 시작 화면에서 <b>이어하기</b>로 지금 상태(입력, 메모, 시간)부터 다시 풀 수 있어요.
          </p>
          <button
            type="button"
            onClick={() => exit(true)}
            className="mt-2 h-14 rounded-2xl bg-indigo-600 text-base font-semibold text-white hover:bg-indigo-500"
          >
            저장하고 나가기
          </button>
          <button
            type="button"
            onClick={() => exit(false)}
            className="h-14 rounded-2xl bg-slate-100 text-base font-semibold text-red-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-red-400"
          >
            저장 안 하고 나가기
          </button>
          <button
            type="button"
            onClick={() => setConfirmExit(false)}
            className="h-12 rounded-2xl text-base font-medium text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            계속 풀기
          </button>
        </div>
      </dialog>
    </>
  );
}
