"use client";

import { HINT_LEVEL_LABEL } from "@/lib/entry";
import { useEffect, useState } from "react";
import { readSavedGame, useGameStore } from "@/store/gameStore";
import { checkSavedGame } from "@/lib/api";

function formatElapsed(ms: number) {
  const total = Math.max(0, Math.floor(ms / 1000));
  return `${Math.floor(total / 60)}분 ${total % 60}초`;
}

/** 시작 화면 맨 위: 저장된 게임이 있으면 "이어하기" */
export function ResumeCard() {
  const resumeGame = useGameStore((s) => s.resumeGame);
  const discardSaved = useGameStore((s) => s.discardSaved);
  const [saved, setSaved] = useState<ReturnType<typeof readSavedGame>>(null);

  // localStorage는 브라우저에서만 읽을 수 있어서 마운트 후에 확인한다
  useEffect(() => {
    const local = readSavedGame();
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSaved(local);
    if (!local?.gameId) return;
    // 서버에서 이미 사라진 게임(DB 초기화, 다른 계정, 이미 끝남)이면 저장본을 정리한다
    let alive = true;
    checkSavedGame(local.gameId).then((r) => {
      if (alive && r === "gone") {
        discardSaved();
        setSaved(null);
      }
    });
    return () => {
      alive = false;
    };
  }, [discardSaved]);

  if (!saved) return null;
  const filled = saved.guess.filter((d) => d !== null).length;

  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-4 rounded-3xl border-2 border-sage-200 bg-sage-50 p-5 dark:border-sage-800 dark:bg-sage-950/50">
      <div>
        <p className="text-base font-bold text-sage-800 dark:text-sage-200">
          저장된 게임이 있어요{" "}
          <span className="text-sm font-normal text-sage-500">
            ({new Date(saved.savedAt).toLocaleString("ko-KR", { month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit" })} 저장)
          </span>
        </p>
        <p className="mt-1 text-sm text-sage-600/80 dark:text-sage-300/80">
          {saved.digitCount}자리 · {HINT_LEVEL_LABEL[saved.hintLevel ?? "few"]} · 시도 {saved.attempts.length}회 ·{" "}
          {formatElapsed(saved.elapsedMs)} · {filled}/{saved.digitCount}칸 입력
        </p>
      </div>
      <div className="grid grid-cols-[1fr_auto] gap-2">
        <button
          type="button"
          onClick={() => resumeGame()}
          className="h-14 rounded-2xl bg-sage-600 text-lg font-bold text-white hover:bg-sage-500 active:scale-[0.99]"
        >
          이어하기
        </button>
        <button
          type="button"
          onClick={() => {
            discardSaved();
            setSaved(null);
          }}
          className="h-14 rounded-2xl px-4 text-sm font-medium text-sage-600 hover:bg-sage-100 dark:text-sage-300 dark:hover:bg-sage-900"
        >
          삭제
        </button>
      </div>
    </div>
  );
}
