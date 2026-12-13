import type { HintAmount } from "./games";
import { request } from "./http";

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
  return request<LeaderboardResponse>(`/api/leaderboard?${qs}`, params.full ? { cache: "no-store" } : undefined);
}
