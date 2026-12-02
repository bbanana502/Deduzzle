import type { AttemptReview, CellFeedback } from "@/lib/puzzle/types";
import type { Difficulty } from "@/store/gameStore";
import type { AskQuery } from "@/lib/puzzle/ask";
import type { GameRecord, ProfileStats } from "@/lib/account";

export type HintAmount = "few" | "normal" | "many";

async function handle<T>(res: Response): Promise<T> {
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body.error ?? "요청에 실패했습니다.");
  return body as T;
}

export function startGame(payload: {
  digitCount: number;
  hintCount: number;
  difficulty: Difficulty;
  nickname?: string;
  hintAmount?: HintAmount;
}) {
  return fetch("/api/games", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  }).then((res) =>
    handle<{
      gameId: string;
      digitCount: number;
      difficulty: Difficulty;
      hintLevel: HintAmount;
      hints: string[];
      minimumRequired: number;
      adjustedToMinimum: boolean;
    }>(res)
  );
}

/** 추가 힌트: query가 없으면 랜덤 힌트, 있으면 조건 질문 (truth = 참/거짓) */
export function requestHint(gameId: string, query?: AskQuery) {
  return fetch(`/api/games/${gameId}/hint`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(query ? { mode: "ask", query } : { mode: "random" }),
  }).then((res) => handle<{ text: string; truth?: boolean }>(res));
}

export function submitGuess(gameId: string, guess: number[]) {
  return fetch(`/api/games/${gameId}/guess`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ guess }),
  }).then((res) =>
    handle<{
      correct: boolean;
      score?: number;
      review?: AttemptReview[];
      feedback?: CellFeedback[];
    }>(res)
  );
}

export type LeaderboardSort = "score" | "time" | "attempts";
export type LeaderboardEntry = {
  rank: number;
  nickname: string;
  /** 계정이 있으면 프로필 주소용 이름 */
  username: string | null;
  digit_count: number;
  score: number;
  attempts: number;
  extra_hints: number;
  time_ms: number;
  finished_at: string;
  isMe: boolean;
};
export type LeaderboardResponse = {
  entries: LeaderboardEntry[];
  me: LeaderboardEntry | null;
  total: number;
  levelSupported: boolean;
};

/**
 * 랭킹: 같은 자릿수 · 같은 힌트 양끼리. 기본은 플레이어별 최고 기록 하나씩.
 * full=true 면 리더보드 페이지용 (100위 + 내 순위)
 */
export function fetchLeaderboard(params: { digitCount: number; level: HintAmount; sort?: LeaderboardSort; bestOnly?: boolean; full?: boolean }) {
  const qs = new URLSearchParams({ digitCount: String(params.digitCount), level: params.level, sort: params.sort ?? "score" });
  if (params.bestOnly === false) qs.set("best", "0");
  if (params.full) qs.set("full", "1");
  return fetch(`/api/leaderboard?${qs}`, params.full ? { cache: "no-store" } : undefined).then((res) => handle<LeaderboardResponse>(res));
}

/** 저장된 게임을 이어할 수 있는지: ok / gone(서버에 없음·끝남) / unknown(네트워크 오류 → 일단 둠) */
export async function checkSavedGame(gameId: string): Promise<"ok" | "gone" | "unknown"> {
  try {
    const res = await fetch(`/api/games/${gameId}`, { cache: "no-store" });
    if (res.status === 401 || res.status === 404) return "gone";
    if (!res.ok) return "unknown";
    const body = (await res.json()) as { playing?: boolean };
    return body.playing ? "ok" : "gone";
  } catch {
    return "unknown";
  }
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
  return fetch(`/api/games/${gameId}/report`, { cache: "no-store" }).then((res) => handle<ReportResponse>(res));
}

// ── 계정 · 프로필 ──
export type MeResponse = { signedIn: boolean; isAnonymous: boolean; username: string | null; accountsReady: boolean };

export function fetchMe() {
  return fetch("/api/me", { cache: "no-store" }).then((res) => handle<MeResponse>(res));
}

export function saveUsername(username: string) {
  return fetch("/api/me", {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username }),
  }).then((res) => handle<{ username: string }>(res));
}

export type ProfileResponse = {
  username: string;
  joinedAt: string;
  isMe: boolean;
  stats?: ProfileStats;
  games: GameRecord[];
  nextBefore: string | null;
};

export function fetchProfile(username: string, before?: string) {
  const qs = before ? `?before=${encodeURIComponent(before)}` : "";
  return fetch(`/api/users/${encodeURIComponent(username)}${qs}`, { cache: "no-store" }).then((res) => handle<ProfileResponse>(res));
}
