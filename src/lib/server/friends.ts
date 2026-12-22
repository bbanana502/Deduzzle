import "server-only";
import type { createAdminClient } from "@/lib/supabase/admin";

type Admin = ReturnType<typeof createAdminClient>;
export type FriendRow = { user_id: string; friend_id: string; status: "pending" | "accepted"; created_at: string; accepted_at: string | null };
export type Relation = "none" | "friends" | "outgoing" | "incoming";

/** 나와 관련된 친구 관계 전부 (보낸·받은 요청 + 친구) */
export async function myFriendRows(admin: Admin, me: string) {
  return admin.from("friendships").select("user_id, friend_id, status, created_at, accepted_at").or(`user_id.eq.${me},friend_id.eq.${me}`).limit(1000).returns<FriendRow[]>();
}

/** 두 사람 사이의 관계 (내 입장에서) */
export async function relationOf(admin: Admin, me: string, other: string): Promise<Relation> {
  const { data } = await admin
    .from("friendships")
    .select("user_id, status")
    .or(`and(user_id.eq.${me},friend_id.eq.${other}),and(user_id.eq.${other},friend_id.eq.${me})`)
    .limit(2)
    .returns<{ user_id: string; status: string }[]>();
  const row = data?.find((r) => r.status === "accepted") ?? data?.[0];
  if (!row) return "none";
  if (row.status === "accepted") return "friends";
  return row.user_id === me ? "outgoing" : "incoming";
}

/** 로그인했고 계정 이름이 있는 사람만 친구 기능을 쓴다 */
export async function friendIdentity(admin: Admin, userId: string) {
  const { data } = await admin.from("profiles").select("username").eq("id", userId).maybeSingle<{ username: string | null }>();
  return data?.username ?? null;
}
