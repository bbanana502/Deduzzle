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

export type AdminDashboard = {
  kpis: {
    players: number;
    games: number;
    won: number;
    hidden: number;
    openInquiries: number;
    gamesToday: number;
    wonToday: number;
    activeToday: number;
    averageScore: number | null;
  };
  daily: { day: string; total: number; won: number }[];
  byDigits: { digits: number; count: number }[];
  byLevel: Record<HintAmount, number>;
  recentInquiries: { id: string; title: string | null; message: string; category: string; status: InquiryStatus; created_at: string }[];
};

export function fetchAdminDashboard() {
  return request<AdminDashboard>("/api/admin/dashboard", { cache: "no-store" });
}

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

export function updateInquiry(id: string, patch: { status?: InquiryStatus; reply?: string }) {
  return request<{ inquiry: AdminInquiry }>(`/api/admin/inquiries/${id}`, { method: "PATCH", json: patch }).then((r) => r.inquiry);
}

export type AdminAccount = {
  id: string;
  kind: "google" | "guest";
  username: string | null;
  nickname: string | null;
  email: string | null;
  /** 지금 관리자로 로그인해 있는 계정 */
  isMe: boolean;
  createdAt: string;
  lastSignInAt: string | null;
  played: number;
  won: number;
  best: number | null;
  lastPlayed: string | null;
};

export type AdminAccountDetail = {
  account: Omit<AdminAccount, "played" | "won" | "best" | "lastPlayed"> & { inquiries: number; puzzles: number };
  stats: import("@/lib/account").ProfileStats;
  games: (import("@/lib/account").GameRecord & { hidden: boolean; source: "daily" | "challenge" | "custom" | null })[];
};

export function fetchAdminAccount(id: string) {
  return request<AdminAccountDetail>(`/api/admin/accounts/${id}`, { cache: "no-store" });
}

export function fetchAdminAccounts(params: { kind?: "all" | "google" | "guest"; q?: string }) {
  const qs = new URLSearchParams();
  if (params.kind && params.kind !== "all") qs.set("kind", params.kind);
  if (params.q) qs.set("q", params.q);
  return request<{
    accounts: AdminAccount[];
    counts: { all: number; google: number; guest: number; emptyGuests: number };
    guestCleanupDays: number;
    /** 고정된 관리자 Google 계정 (목록에는 없음) */
    admin: { email: string | null; lastSignInAt: string | null } | null;
  }>(
    `/api/admin/accounts?${qs}`,
    { cache: "no-store" }
  );
}

export function deleteAccount(id: string) {
  return request<{ removed: boolean }>(`/api/admin/accounts/${id}`, { method: "DELETE" });
}

/** 기록 없는 오래된 게스트 정리 */
export function cleanupGuests() {
  return request<{ removed: number }>("/api/admin/accounts", { method: "DELETE" });
}

// ── 문제 관리 ──

export type AdminPuzzle = {
  id: string;
  title: string;
  message: string | null;
  creator_name: string;
  digit_count: number;
  hint_level: string;
  is_public: boolean;
  hidden: boolean;
  created_at: string;
  players: number;
  solved: number;
  likes: number;
  reports: number;
  reasons: string[];
};

export function fetchAdminPuzzles() {
  return request<{ items: AdminPuzzle[] }>("/api/admin/puzzles", { cache: "no-store" }).then((r) => r.items);
}

export function setPuzzleHidden(id: string, hidden: boolean) {
  return request<{ hidden: boolean }>(`/api/admin/puzzles/${id}`, { method: "PATCH", json: { hidden } });
}
