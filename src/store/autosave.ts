"use client";

import { useEffect } from "react";
import { create } from "zustand";
import { useGameStore } from "./gameStore";
import { beaconBoard, saveBoard } from "@/lib/api";
import type { BoardSnapshot } from "@/lib/game/board";

/**
 * 진행 중인 판을 서버에 자동 저장한다.
 * - 입력·메모가 바뀌면 잠깐 모았다가(DEBOUNCE_MS) 저장
 * - 탭을 숨기거나 페이지를 떠날 때(새로고침 포함) sendBeacon으로 마지막 상태를 보냄
 * - 정답 제출·추가 힌트는 서버가 이미 기록하므로 보드만 저장한다
 */
const DEBOUNCE_MS = 1200;

export type SaveStatus = "idle" | "saving" | "saved" | "error";

type SaveState = { status: SaveStatus; savedAt: number | null; lastSig: string | null };
export const useSaveStatus = create<SaveState>(() => ({ status: "idle", savedAt: null, lastSig: null }));

type GameSnapshotSource = ReturnType<typeof useGameStore.getState>;

/** 저장할 보드 (시간은 저장 시점 기준으로 계산) */
export function snapshotOf(s: GameSnapshotSource): BoardSnapshot {
  return {
    guess: s.guess,
    selected: s.selected,
    pencil: s.pencil,
    cellText: s.cellText,
    freeNotes: s.freeNotes,
    checkedHints: s.checkedHints,
    elapsedMs: Date.now() - s.startedAt,
  };
}

/** "바뀐 게 있는지" 비교용 (시간·선택 칸은 계속 바뀌므로 뺀다) */
export function boardSignature(s: Pick<GameSnapshotSource, "guess" | "pencil" | "cellText" | "freeNotes" | "checkedHints">) {
  return JSON.stringify([s.guess, s.pencil, s.cellText, s.freeNotes, s.checkedHints]);
}

let inFlight: Promise<boolean> | null = null;

/** 지금 상태를 바로 저장한다. 성공하면 true (진행 중인 판이 없으면 그냥 true) */
export async function flushSave(): Promise<boolean> {
  const s = useGameStore.getState();
  if (s.phase !== "playing" || !s.gameId) return true;
  // 저장이 진행 중이면 끝난 뒤 최신 상태로 한 번 더 (순서가 뒤바뀌어 옛 상태가 덮어쓰지 않게)
  if (inFlight) await inFlight.catch(() => false);
  const sig = boardSignature(s);
  const gameId = s.gameId;
  useSaveStatus.setState({ status: "saving" });
  inFlight = saveBoard(gameId, snapshotOf(s))
    .then(() => {
      useSaveStatus.setState({ status: "saved", savedAt: Date.now(), lastSig: sig });
      return true;
    })
    .catch(() => {
      useSaveStatus.setState({ status: "error" });
      return false;
    })
    .finally(() => {
      inFlight = null;
    });
  return inFlight;
}

/** 게임 화면에서 한 번 호출: 바뀔 때마다 자동 저장 + 떠날 때 마지막 저장 */
export function useAutosave() {
  const gameId = useGameStore((s) => s.gameId);
  const playing = useGameStore((s) => s.phase === "playing");

  useEffect(() => {
    if (!playing || !gameId) return;
    useSaveStatus.setState({ status: "saved", savedAt: Date.now(), lastSig: boardSignature(useGameStore.getState()) });

    let timer: ReturnType<typeof setTimeout> | undefined;
    const unsubscribe = useGameStore.subscribe((s) => {
      if (s.phase !== "playing" || s.gameId !== gameId) return;
      if (boardSignature(s) === useSaveStatus.getState().lastSig) return;
      clearTimeout(timer);
      timer = setTimeout(() => void flushSave(), DEBOUNCE_MS);
    });

    // 페이지를 떠나는 순간(새로고침·탭 닫기·앱 전환)에는 응답을 기다릴 수 없어서 beacon으로
    const sendLast = () => {
      const s = useGameStore.getState();
      if (s.phase === "playing" && s.gameId === gameId) beaconBoard(gameId, snapshotOf(s));
    };
    const onVisibility = () => document.visibilityState === "hidden" && sendLast();
    window.addEventListener("pagehide", sendLast);
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      clearTimeout(timer);
      unsubscribe();
      window.removeEventListener("pagehide", sendLast);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [gameId, playing]);
}

// ── 새로고침 뒤 자동으로 이어하기 ──
// 탭마다 따로 기억한다(sessionStorage): 이 탭에서 풀던 판이 있으면 새로고침 직후 시작 화면 대신 바로 그 판으로.
const ACTIVE_KEY = "deduzzle:active-game";

export function rememberActiveGame(gameId: string | null) {
  try {
    if (gameId) sessionStorage.setItem(ACTIVE_KEY, gameId);
    else sessionStorage.removeItem(ACTIVE_KEY);
  } catch {
    /* 저장소를 못 쓰면 새로고침 후 이어하기 카드로 들어가면 된다 */
  }
}

export function readActiveGame(): string | null {
  try {
    return sessionStorage.getItem(ACTIVE_KEY);
  } catch {
    return null;
  }
}

// ── 예전 방식(브라우저 저장) 호환 ──
// 서버 저장 전에 이 브라우저에 저장해 둔 판이 있으면, 서버에 보드가 없을 때 한 번만 가져다 쓴다.
const LEGACY_KEY = "deduzzle:saved-game";

export function takeLegacyBoard(gameId: string): BoardSnapshot | null {
  try {
    const raw = localStorage.getItem(LEGACY_KEY);
    if (!raw) return null;
    localStorage.removeItem(LEGACY_KEY);
    const s = JSON.parse(raw);
    if (s?.gameId !== gameId) return null;
    return {
      guess: s.guess,
      selected: s.selected ?? 0,
      pencil: s.pencil,
      cellText: s.cellText ?? [],
      freeNotes: s.freeNotes ?? "",
      checkedHints: s.checkedHints ?? [],
      elapsedMs: s.elapsedMs ?? 0,
    };
  } catch {
    return null;
  }
}

/** 이어할 판을 서버에서 가져온다 (서버에 보드가 아직 없으면 예전 브라우저 저장본으로 채움) */
export async function loadResumableGame() {
  const { fetchActiveGame } = await import("@/lib/api");
  const game = await fetchActiveGame();
  if (game && !game.board) game.board = takeLegacyBoard(game.gameId);
  return game;
}
