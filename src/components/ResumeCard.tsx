"use client";

import { HINT_LEVEL_LABEL } from "@/lib/entry";
import { useEffect, useState } from "react";
import { useGameStore } from "@/store/gameStore";
import { loadResumableGame, rememberActiveGame } from "@/store/autosave";
import { abandonGame } from "@/lib/api";
import { useSubmitLock } from "@/lib/hooks/useSubmitLock";
import type { ActiveGame } from "@/lib/game/board";

function formatElapsed(ms: number) {
  const total = Math.max(0, Math.floor(ms / 1000));
  return `${Math.floor(total / 60)}분 ${total % 60}초`;
}

/**
 * 시작 화면 맨 위: 서버에 진행 중인 판이 있으면 "이어하기".
 * 서버에 저장되므로 새로고침·다른 브라우저(같은 계정)에서도 이어진다.
 */
export function ResumeCard() {
  const resumeGame = useGameStore((s) => s.resumeGame);
  const [saved, setSaved] = useState<ActiveGame | null>(null);
  const { pending: removing, run } = useSubmitLock();

  useEffect(() => {
    let alive = true;
    // 확인에 실패하면(네트워크 등) 카드를 안 보일 뿐 시작은 그대로 할 수 있다
    loadResumableGame()
      .then((g) => alive && setSaved(g))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  if (!saved) return null;
  const filled = saved.board?.guess.filter((d) => d !== null).length ?? 0;

  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-4 rounded-3xl border-2 border-sage-200 bg-sage-50 p-5 dark:border-sage-800 dark:bg-sage-950/50">
      <div>
        <p className="text-base font-bold text-sage-800 dark:text-sage-200">
          풀던 게임이 있어요{" "}
          <span className="text-sm font-normal text-sage-500">
            ({new Date(saved.savedAt).toLocaleString("ko-KR", { month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit" })} 저장)
          </span>
        </p>
        <p className="mt-1 text-sm text-sage-600/80 dark:text-sage-300/80">
          {saved.digitCount}자리 · {HINT_LEVEL_LABEL[saved.hintLevel]} · 시도 {saved.attempts.length}회 ·{" "}
          {formatElapsed(saved.board?.elapsedMs ?? 0)} · {filled}/{saved.digitCount}칸 입력
        </p>
      </div>
      <div className="grid grid-cols-[1fr_auto] gap-2">
        <button
          type="button"
          onClick={() => {
            rememberActiveGame(saved.gameId);
            resumeGame(saved);
          }}
          className="h-14 rounded-2xl bg-sage-600 text-lg font-bold text-white hover:bg-sage-500 active:scale-[0.99]"
        >
          이어하기
        </button>
        <button
          type="button"
          disabled={removing}
          onClick={() =>
            run(async () => {
              await abandonGame(saved.gameId).catch(() => {});
              setSaved(null);
            })
          }
          className="h-14 rounded-2xl px-4 text-sm font-medium text-sage-600 hover:bg-sage-100 disabled:opacity-50 dark:text-sage-300 dark:hover:bg-sage-900"
        >
          {removing ? "지우는 중" : "삭제"}
        </button>
      </div>
    </div>
  );
}
