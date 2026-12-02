"use client";

import { useEffect, useRef, useState } from "react";
import { boardSignature, useGameStore } from "@/store/gameStore";

const icon = "h-5 w-5 fill-none stroke-current stroke-2 [stroke-linecap:round] [stroke-linejoin:round]";

/** 게임 중 오른쪽 위: [저장] [나가기] + 나가기 확인 창 */
export function GameHeaderActions() {
  const saveGame = useGameStore((s) => s.saveGame);
  const reset = useGameStore((s) => s.reset);
  // 저장한 뒤로 아무것도 안 바꿨으면 true
  // 저장한 뒤로 안 바꿨거나, 저장 전이라도 판을 시작한 뒤 아무것도 안 했으면 "바뀐 게 없음"
  const upToDate = useGameStore((s) => s.lastSavedSig !== null && s.lastSavedSig === boardSignature(s));
  const noChanges = useGameStore((s) => {
    const sig = boardSignature(s);
    return s.lastSavedSig !== null ? s.lastSavedSig === sig : s.startSig === sig;
  });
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

  // 저장 안 한 변경이 있으면 새로고침·탭 닫기·다른 사이트로 이동 전에 브라우저가 한 번 묻는다
  // (앱 안에서 / 로 가는 건 상태가 메모리에 남아 있어서 다시 들어오면 그대로 이어진다)
  useEffect(() => {
    if (noChanges) return;
    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [noChanges]);

  const save = () => setSaved(saveGame() ? "ok" : "fail");
  const hasSave = useGameStore((s) => s.lastSavedSig !== null);
  // 저장 안 하고 나가도 마지막 저장본은 남긴다 (지우기는 시작 화면 '이어하기' 카드의 삭제로만)
  const exit = (keep: boolean) => {
    if (keep) saveGame();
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
            saved === "ok" || (saved === "idle" && upToDate)
              ? "bg-sage-100 text-sage-700 dark:bg-sage-900/60 dark:text-sage-300"
              : saved === "fail"
                ? "bg-clay-100 text-clay-600"
                : "bg-paper text-ink-700 shadow-sm ring-1 ring-ink-200 hover:bg-ink-50 dark:bg-ink-900 dark:text-ink-200 dark:ring-ink-700"
          }`}
        >
          {saved === "ok" || (saved === "idle" && upToDate) ? (
            <svg viewBox="0 0 24 24" className={icon}>
              <path d="m5 12 5 5L20 7" />
            </svg>
          ) : (
            <svg viewBox="0 0 24 24" className={icon}>
              <path d="M5 3h11l3 3v13a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V3ZM8 3v5h7V3M8 21v-7h8v7" />
            </svg>
          )}
          {saved === "fail" ? "저장 실패" : saved === "ok" || upToDate ? "저장됨" : "저장"}
        </button>
        <button
          type="button"
          onClick={() => (noChanges ? reset() : setConfirmExit(true))}
          className={`${btn} bg-ink-800 text-white hover:bg-ink-700 dark:bg-ink-100 dark:text-ink-900`}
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
          <h2 className="text-lg font-bold">저장하지 않은 변경이 있어요</h2>
          <p className="text-sm text-ink-500 dark:text-ink-400">
            저장하면 시작 화면에서 <b>이어하기</b>로 지금 상태(입력, 메모, 시간)부터 다시 풀 수 있어요.
            <br />
            저장은 이 브라우저에 한 판만 남아요.
          </p>
          <button
            type="button"
            onClick={() => exit(true)}
            className="mt-2 h-14 rounded-2xl bg-sage-600 text-base font-semibold text-white hover:bg-sage-500"
          >
            저장하고 나가기
          </button>
          <button
            type="button"
            onClick={() => exit(false)}
            className="h-14 rounded-2xl bg-ink-100 text-base font-semibold text-clay-600 hover:bg-ink-200 dark:bg-ink-800 dark:text-clay-400"
          >
            {hasSave ? "마지막 저장 상태로 두고 나가기" : "저장 안 하고 나가기"}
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
