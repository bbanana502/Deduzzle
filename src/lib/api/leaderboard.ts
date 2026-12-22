import type { HintAmount } from "./games";
import { request } from "./http";

export type LeaderboardSort = "score" | "time" | "attempts";
export type LeaderboardEntry = {
  rank: number;
  nickname: string;
  /** 계정이 있으면 프로필 주소용 이름 */
  username: string | null;
  digit_count: number;
  hint_level: HintAmount;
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
 * 랭킹. 기본은 플레이어별 최고 기록 하나씩. full=true 면 리더보드 페이지용 (100위 + 내 순위)
 * digitCount 0 · level "all" = 전체 (점수 공식이 모든 조건에 같아서 함께 비교할 수 있다)
 */
export function fetchLeaderboard(params: { digitCount: number; level: HintAmount | "all"; sort?: LeaderboardSort; bestOnly?: boolean; full?: boolean }) {
  const qs = new URLSearchParams({ digitCount: params.digitCount ? String(params.digitCount) : "all", level: params.level, sort: params.sort ?? "score" });
  if (params.bestOnly === false) qs.set("best", "0");
  if (params.full) qs.set("full", "1");
  return request<LeaderboardResponse>(`/api/leaderboard?${qs}`, params.full ? { cache: "no-store" } : undefined);
}
