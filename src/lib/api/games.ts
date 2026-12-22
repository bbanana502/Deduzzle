import type { AttemptReview, CellFeedback } from "@/lib/puzzle/types";
import type { Difficulty } from "@/store/gameStore";
import type { AskQuery } from "@/lib/puzzle/ask";
import type { ActiveGame, BoardSnapshot } from "@/lib/game/board";
import { request } from "./http";

export type HintAmount = "few" | "normal" | "many";

/** requestId: 시작 버튼을 한 번 누를 때마다 새로 만든다. 같은 id로 두 번 와도 서버는 판을 하나만 만든다 */
export function startGame(payload: {
  digitCount: number;
  hintCount: number;
  difficulty: Difficulty;
  nickname?: string;
  hintAmount?: HintAmount;
  requestId: string;
  /** 오늘의 퍼즐 */
  daily?: boolean;
  /** 친구 도전: 친구가 푼 판 id */
  challengeOf?: string;
  /** 문제 만들기로 만든 문제 id */
  customId?: string;
}) {
  return request<{
    gameId: string;
    digitCount: number;
    difficulty: Difficulty;
    hintLevel: HintAmount;
    hints: string[];
    minimumRequired: number;
    adjustedToMinimum: boolean;
    dailyDay?: string | null;
    challengeOf?: string | null;
    customId?: string | null;
  }>("/api/games", { method: "POST", json: payload });
}

/** 추가 힌트: query가 없으면 랜덤 힌트, 있으면 조건 질문 (truth = 참/거짓) */
export function requestHint(gameId: string, query?: AskQuery) {
  return request<{ text: string; truth?: boolean }>(`/api/games/${gameId}/hint`, {
    method: "POST",
    json: query ? { mode: "ask", query } : { mode: "random" },
  });
}

export function submitGuess(gameId: string, guess: number[]) {
  return request<{ correct: boolean; attemptId?: string; score?: number; review?: AttemptReview[]; feedback?: CellFeedback[] }>(
    `/api/games/${gameId}/guess`,
    { method: "POST", json: { guess } }
  );
}

/** 오답 원인 보기 (처음 볼 때만 감점, charged = 이번에 감점됐는지) */
export function revealCause(gameId: string, attemptId: string) {
  return request<{ cause: string; charged: boolean }>(`/api/games/${gameId}/cause`, {
    method: "POST",
    json: { attemptId },
  });
}

// ── 서버 자동 저장 · 이어하기 ──

/** 이어할 수 있는 판 (없으면 null) */
export function fetchActiveGame() {
  return request<{ game: ActiveGame | null }>("/api/games/active", { cache: "no-store" }).then((r) => r.game);
}

export function saveBoard(gameId: string, board: BoardSnapshot) {
  return request<{ savedAt: string }>(`/api/games/${gameId}/board`, { method: "PUT", json: board });
}

/** 페이지를 떠나는 순간에도 전송되게 (응답은 못 받음). 브라우저가 지원하지 않으면 false */
export function beaconBoard(gameId: string, board: BoardSnapshot) {
  if (typeof navigator === "undefined" || !navigator.sendBeacon) return false;
  const blob = new Blob([JSON.stringify(board)], { type: "application/json" });
  return navigator.sendBeacon(`/api/games/${gameId}/board`, blob);
}

/** 이어하기에서 지우기 (기록은 남는다) */
export function abandonGame(gameId: string) {
  return request<void>(`/api/games/${gameId}/board`, { method: "DELETE" });
}

export type ReportResponse =
  | { account: "guest"; rank: { position: number; total: number } }
  | {
      account: "google";
      rank: { position: number; total: number };
      stats: { solved: number; best: number; average: number; newBest: boolean };
      verifyCode: string;
    };

/** 성적표에 들어갈 서버 데이터 (순위, 로그인 사용자의 누적 기록) */
export function fetchReport(gameId: string) {
  return request<ReportResponse>(`/api/games/${gameId}/report`, { cache: "no-store" });
}

export type DailyInfo =
  | { ready: false; day: string; number: number }
  | {
      ready: true;
      day: string;
      number: number;
      digitCount: number;
      hintLevel: HintAmount;
      players: number;
      solved: number;
      top: { rank: number; nickname: string; username: string | null; score: number; timeMs: number; attempts: number; isMe: boolean }[];
      me: { gameId: string; status: string; score: number | null; rank: number | null } | null;
    };

/** 오늘의 퍼즐 정보 (번호 · 순위 · 내 상태) */
export function fetchDaily() {
  return request<DailyInfo>("/api/daily", { cache: "no-store" });
}

export type ChallengeResult = { nickname: string; status: string; score: number | null; timeMs: number | null; attempts: number; extraHints: number; isMe: boolean; gameId: string };
export type ChallengeInfo = {
  owner: ChallengeResult;
  digitCount: number;
  hintLevel: HintAmount;
  dailyNumber: number | null;
  isOwner: boolean;
  me: ChallengeResult | null;
  challengers: ChallengeResult[];
};

/** 친구 도전장 정보 */
export function fetchChallenge(gameId: string) {
  return request<ChallengeInfo>(`/api/challenge/${gameId}`, { cache: "no-store" });
}

// ── 문제 만들기 ──

export function createPuzzle(payload: { secret: string; hintLevel: HintAmount; title: string; message?: string; nickname?: string }) {
  return request<{ id: string; hintCount: number }>("/api/puzzles", { method: "POST", json: payload });
}

export type PuzzleInfo = {
  id: string;
  title: string;
  message: string | null;
  creatorName: string;
  digitCount: number;
  hintLevel: HintAmount;
  hintCount: number;
  createdAt: string;
  isCreator: boolean;
  players: number;
  solved: number;
  top: { rank: number; gameId: string; nickname: string; score: number; timeMs: number; attempts: number; isMe: boolean }[];
  me: { gameId: string; status: string; score: number | null } | null;
};

export function fetchPuzzle(id: string) {
  return request<PuzzleInfo>(`/api/puzzles/${id}`, { cache: "no-store" });
}

export type MyPuzzle = { id: string; title: string; digit_count: number; hint_level: HintAmount; created_at: string; players: number; solved: number };

export function fetchMyPuzzles() {
  return request<{ puzzles: MyPuzzle[] }>("/api/puzzles/mine", { cache: "no-store" }).then((r) => r.puzzles);
}

export function deletePuzzle(id: string) {
  return request<{ removed: boolean }>(`/api/puzzles/${id}`, { method: "DELETE" });
}
