import type { GameRecord, ProfileStats } from "@/lib/account";
import { request } from "./http";

export type MeResponse = { signedIn: boolean; isAnonymous: boolean; username: string | null; accountsReady: boolean; isAdmin?: boolean };

export function fetchMe() {
  return request<MeResponse>("/api/me", { cache: "no-store" });
}

export function saveUsername(username: string) {
  return request<{ username: string }>("/api/me", { method: "PUT", json: { username } });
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
  return request<ProfileResponse>(`/api/users/${encodeURIComponent(username)}${qs}`, { cache: "no-store" });
}
