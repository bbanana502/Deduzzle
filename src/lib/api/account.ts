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
  /** 보는 사람과의 친구 관계 (로그인 안 했거나 내 프로필이면 null) */
  friend?: FriendRelation | null;
  stats?: ProfileStats;
  games: GameRecord[];
  nextBefore: string | null;
};

export function fetchProfile(username: string, before?: string) {
  const qs = before ? `?before=${encodeURIComponent(before)}` : "";
  return request<ProfileResponse>(`/api/users/${encodeURIComponent(username)}${qs}`, { cache: "no-store" });
}

// ── 친구 ──

export type FriendRelation = "none" | "friends" | "outgoing" | "incoming";
export type FriendsResponse =
  | { needsAccount: true }
  | {
      needsAccount?: false;
      me: string;
      ranking: { rank: number; username: string; isMe: boolean; total: number; solved: number; best: number; last: string | null; today: number | null }[];
      incoming: { username: string; createdAt: string }[];
      outgoing: { username: string; createdAt: string }[];
      puzzles: { id: string; title: string; creatorName: string; digitCount: number; createdAt: string }[];
    };

export function fetchFriends() {
  return request<FriendsResponse>("/api/friends", { cache: "no-store" });
}

export function addFriend(username: string) {
  return request<{ status: FriendRelation; username: string }>("/api/friends", { method: "POST", json: { username } });
}

export function answerFriend(username: string, accept: boolean) {
  return request<{ status: FriendRelation }>("/api/friends", { method: "PATCH", json: { username, accept } });
}

export function removeFriend(username: string) {
  return request<{ status: FriendRelation }>(`/api/friends?username=${encodeURIComponent(username)}`, { method: "DELETE" });
}
