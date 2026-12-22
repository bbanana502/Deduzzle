"use client";

import { useCallback, useRef } from "react";
import { startGame, type HintAmount } from "@/lib/api";
import { ensureSession } from "@/lib/supabase/ensureSession";
import { writeLastSetup } from "@/lib/entry";
import { useGameStore } from "@/store/gameStore";
import { rememberActiveGame } from "@/store/autosave";
import { useSubmitLock } from "./useSubmitLock";

/** 같은 시작 요청을 서버가 알아보게 하는 키. crypto.randomUUID가 없는 오래된 브라우저용 대체 포함 */
function newRequestId() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return "10000000-1000-4000-8000-100000000000".replace(/[018]/g, (c) =>
    (Number(c) ^ ((Math.random() * 16) >> (Number(c) / 4))).toString(16)
  );
}

/** source: 오늘의 퍼즐 또는 친구 도전 (이때 자릿수·힌트 양은 문제에 따라 정해진다) */
type StartOptions = { digitCount: number; hintAmount: HintAmount; nickname: string; source?: { daily: true } | { challengeOf: string } | { customId: string } };

/**
 * "게임 시작" 공용 (설정 화면 · 처음 화면 바로 시작 · 결과 화면 새 게임).
 * 중복 시작을 두 겹으로 막는다:
 * 1. 화면: 처리 중에는 다시 눌러도 무시 (useSubmitLock)
 * 2. 서버: 누를 때마다 requestId를 보내고, 같은 id면 새 판 대신 이미 만든 판을 돌려준다.
 *    실패 후 다시 눌러도 같은 조건이면 같은 id를 써서, 응답만 못 받은 첫 요청의 판을 그대로 받는다.
 * 성공하면 true, 실패하면 오류를 던진다 (이미 처리 중이라 무시됐으면 false).
 */
export function useStartGame() {
  const { pending, run } = useSubmitLock();
  const pendingKey = useRef<{ key: string; id: string } | null>(null);

  const start = useCallback(
    async (opts: StartOptions): Promise<boolean> => {
      const result = await run(async () => {
        await ensureSession();
        const key = `${opts.digitCount}:${opts.hintAmount}:${opts.nickname}:${JSON.stringify(opts.source ?? null)}`;
        if (pendingKey.current?.key !== key) pendingKey.current = { key, id: newRequestId() };
        const res = await startGame({
          digitCount: opts.digitCount,
          hintCount: 1, // 힌트는 최소 조합을 기본으로, 고른 양만큼 서버가 더 얹어 준다
          difficulty: "hard",
          nickname: opts.nickname,
          hintAmount: opts.hintAmount,
          requestId: pendingKey.current.id,
          ...(opts.source ?? {}),
        });
        pendingKey.current = null;
        // 같은 문제 풀기는 내 "마지막 설정"을 바꾸지 않는다
        if (!opts.source) writeLastSetup({ digitCount: opts.digitCount, hintAmount: opts.hintAmount });
        rememberActiveGame(res.gameId);
        useGameStore.getState().startGame({
          gameId: res.gameId,
          digitCount: res.digitCount,
          difficulty: res.difficulty,
          hintLevel: res.hintLevel ?? opts.hintAmount,
          hints: res.hints,
          nickname: opts.nickname,
          dailyDay: res.dailyDay ?? null,
          challengeOf: res.challengeOf ?? null,
          customId: res.customId ?? null,
        });
        return true;
      });
      return result ?? false;
    },
    [run]
  );

  return { pending, start };
}
