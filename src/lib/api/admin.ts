import type { AdminInquiry, InquiryStatus } from "@/lib/inquiry";
import type { HintAmount } from "./games";
import { request } from "./http";

export type AdminStats = {
  playersTotal: number;
  gamesToday: number;
  wonTotal: number;
  hiddenTotal: number;
  openInquiries: number;
};

export type AdminSort = "score" | "time" | "attempts" | "recent";
export type AdminGame = {
  id: string;
  /** 숨기지 않은 기록 중 순위 (숨긴 기록·최신순이면 null) */
  rank: number | null;
  nickname: string;
  username: string | null;
  digit_count: number;
  hint_level: HintAmount;
  score: number;
  attempts: number;
  extra_hints: number;
  time_ms: number;
  finished_at: string;
  hidden: boolean;
};

export function fetchAdminStats() {
  return request<AdminStats>("/api/admin/stats", { cache: "no-store" });
}

export function fetchAdminGames(params: {
  digitCount?: number;
  level?: HintAmount;
  q?: string;
  hidden?: "all" | "only" | "none";
  sort?: AdminSort;
  bestOnly?: boolean;
  offset?: number;
}) {
  const qs = new URLSearchParams();
  if (params.digitCount) qs.set("digitCount", String(params.digitCount));
  if (params.level) qs.set("level", params.level);
  if (params.q) qs.set("q", params.q);
  if (params.hidden) qs.set("hidden", params.hidden);
  if (params.sort) qs.set("sort", params.sort);
  if (params.bestOnly) qs.set("best", "1");
  if (params.offset) qs.set("offset", String(params.offset));
  return request<{ games: AdminGame[]; total: number; nextOffset: number | null }>(`/api/admin/games?${qs}`, { cache: "no-store" });
}

export function setGameHidden(id: string, hidden: boolean) {
  return request<{ hidden: boolean }>(`/api/admin/games/${id}`, { method: "PATCH", json: { hidden } });
}

export function deleteGame(id: string) {
  return request<void>(`/api/admin/games/${id}`, { method: "DELETE" });
}

export type InquiryCounts = Record<InquiryStatus | "all", number>;

export function fetchAdminInquiries(status: InquiryStatus | "all") {
  return request<{ inquiries: AdminInquiry[]; counts?: InquiryCounts }>(`/api/admin/inquiries?status=${status}`, { cache: "no-store" });
}

export function updateInquiry(id: string, patch: { status?: InquiryStatus; reply?: string; isPrivate?: true }) {
  return request<{ inquiry: AdminInquiry }>(`/api/admin/inquiries/${id}`, { method: "PATCH", json: patch }).then((r) => r.inquiry);
}
