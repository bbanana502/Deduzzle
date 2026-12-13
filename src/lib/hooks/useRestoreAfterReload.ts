"use client";

import { useEffect, useState } from "react";
import { useGameStore } from "@/store/gameStore";
import { loadResumableGame, readActiveGame, rememberActiveGame } from "@/store/autosave";

/**
 * 이 탭에서 풀던 판이 있는데 새로고침했으면, 시작 화면 대신 서버에 저장된 그 판으로 바로 돌아간다.
 * 반환값: 복원을 시도하는 중이면 true (그동안 화면은 스켈레톤)
 */
export function useRestoreAfterReload() {
  const [restoring, setRestoring] = useState(false);

  useEffect(() => {
    const marked = readActiveGame();
    if (!marked || useGameStore.getState().phase !== "setup") return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setRestoring(true);
    let alive = true;
    loadResumableGame()
      .then((game) => {
        if (!alive) return;
        if (game?.gameId === marked) useGameStore.getState().resumeGame(game);
        else rememberActiveGame(null);
      })
      .catch(() => {
        /* 못 불러오면 시작 화면 (이어하기 카드로 다시 시도할 수 있다) */
      })
      .finally(() => alive && setRestoring(false));
    return () => {
      alive = false;
    };
  }, []);

  return restoring;
}
