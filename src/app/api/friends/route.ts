import type { NextRequest } from "next/server";
import { getAuthInfo } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { jsonError, jsonNoStore } from "@/lib/server/http";
import { escapeLike, normalizeUsername } from "@/lib/account";
import { friendIdentity, myFriendRows } from "@/lib/server/friends";
import { todayKey } from "@/lib/daily";

const MAX_FRIENDS = 200;
type Admin = ReturnType<typeof createAdminClient>;

async function findUser(admin: Admin, raw: unknown) {
  const name = typeof raw === "string" ? normalizeUsername(raw) : "";
  if (!name) return null;
  const { data } = await admin.from("profiles").select("id, username").ilike("username", escapeLike(name)).maybeSingle<{ id: string; username: string }>();
  return data;
}

/** 친구 기능을 쓸 수 있는 사람인지 확인 (Google 계정 + 계정 이름) */
async function gate() {
  const auth = await getAuthInfo();
  if (!auth) return { denied: jsonError("로그인이 필요합니다.", 401) } as const;
  const admin = createAdminClient();
  const username = await friendIdentity(admin, auth.userId);
  if (auth.isAnonymous || !username) return { denied: jsonError("친구는 Google 계정으로 로그인하고 계정 이름을 만든 뒤에 쓸 수 있어요.", 403) } as const;
  return { auth, admin, username } as const;
}

/**
 * 내 친구 화면: 친구 순위(나 포함, 총점 순) · 받은 요청 · 보낸 요청 · 친구가 게시판에 올린 문제.
 * 로그인 안 했거나 계정 이름이 없으면 { needsAccount: true }
 */
export async function GET() {
  const auth = await getAuthInfo();
  const admin = createAdminClient();
  const username = auth ? await friendIdentity(admin, auth.userId) : null;
  if (!auth || auth.isAnonymous || !username) return jsonNoStore({ needsAccount: true });

  const { data: rows, error } = await myFriendRows(admin, auth.userId);
  if (error) return jsonError(error.code === "42P01" ? "친구 기능을 준비 중이에요." : "불러오지 못했어요.", 503);
  const me = auth.userId;
  const other = (r: { user_id: string; friend_id: string }) => (r.user_id === me ? r.friend_id : r.user_id);
  const ids = [...new Set((rows ?? []).map(other))];
  const friendIds = (rows ?? []).filter((r) => r.status === "accepted").map(other);
  const rankIds = [me, ...friendIds];

  const [{ data: profiles }, { data: games }, { data: puzzles }] = await Promise.all([
    ids.length ? admin.from("profiles").select("id, username").in("id", ids) : Promise.resolve({ data: [] as { id: string; username: string }[] }),
    admin.from("games").select("user_id, status, score, created_at, daily_day").in("user_id", rankIds).neq("status", "abandoned").limit(20000),
    friendIds.length
      ? admin.from("custom_puzzles").select("id, title, creator_id, creator_name, digit_count, created_at").in("creator_id", friendIds).eq("is_public", true).eq("hidden", false).order("created_at", { ascending: false }).limit(20)
      : Promise.resolve({ data: [] as { id: string; title: string; creator_id: string; creator_name: string; digit_count: number; created_at: string }[] }),
  ]);
  const nameOf = new Map((profiles ?? []).map((p) => [p.id, p.username as string]));
  nameOf.set(me, username);
  const today = todayKey();
  const stat = new Map(rankIds.map((id) => [id, { total: 0, solved: 0, best: 0, last: null as string | null, today: null as number | null }]));
  for (const g of games ?? []) {
    const s = stat.get(g.user_id)!;
    if (!s.last || g.created_at > s.last) s.last = g.created_at;
    if (g.status !== "won") continue;
    const sc = Number(g.score);
    s.total += sc;
    s.solved++;
    s.best = Math.max(s.best, sc);
    if (g.daily_day === today) s.today = sc;
  }
  const ranking = rankIds
    .filter((id) => nameOf.get(id))
    .map((id) => ({ username: nameOf.get(id)!, isMe: id === me, ...stat.get(id)!, total: Math.round(stat.get(id)!.total * 100) / 100 }))
    .sort((a, b) => b.total - a.total || b.solved - a.solved)
    .map((r, i) => ({ ...r, rank: i + 1 }));

  const pending = (rows ?? []).filter((r) => r.status === "pending");
  return jsonNoStore({
    me: username,
    ranking,
    incoming: pending.filter((r) => r.friend_id === me && nameOf.get(r.user_id)).map((r) => ({ username: nameOf.get(r.user_id)!, createdAt: r.created_at })),
    outgoing: pending.filter((r) => r.user_id === me && nameOf.get(r.friend_id)).map((r) => ({ username: nameOf.get(r.friend_id)!, createdAt: r.created_at })),
    puzzles: (puzzles ?? []).map((p) => ({ id: p.id, title: p.title, creatorName: nameOf.get(p.creator_id) ?? p.creator_name, digitCount: p.digit_count, createdAt: p.created_at })),
  });
}

/** 친구 요청 보내기 ({ username }). 상대가 이미 나에게 요청했으면 바로 친구가 된다 */
export async function POST(request: Request) {
  const g = await gate();
  if (g.denied) return g.denied;
  const { auth, admin } = g;
  const body = await request.json().catch(() => null);
  const target = await findUser(admin, body?.username);
  if (!target) return jsonError("그런 이름의 계정이 없어요.", 404);
  if (target.id === auth.userId) return jsonError("나 자신은 친구로 추가할 수 없어요.", 400);

  const { data: rows, error } = await myFriendRows(admin, auth.userId);
  if (error) return jsonError("친구 기능을 준비 중이에요.", 503);
  const between = (rows ?? []).filter((r) => r.user_id === target.id || r.friend_id === target.id);
  if (between.some((r) => r.status === "accepted")) return jsonError("이미 친구예요.", 409);
  if (between.some((r) => r.user_id === auth.userId)) return jsonError("이미 친구 요청을 보냈어요.", 409);
  const theirs = between.find((r) => r.user_id === target.id);
  if (theirs) {
    await admin.from("friendships").update({ status: "accepted", accepted_at: new Date().toISOString() }).eq("user_id", target.id).eq("friend_id", auth.userId);
    return jsonNoStore({ status: "friends", username: target.username });
  }
  if ((rows ?? []).length >= MAX_FRIENDS) return jsonError(`친구와 요청은 ${MAX_FRIENDS}명까지예요.`, 429);
  const { error: insErr } = await admin.from("friendships").insert({ user_id: auth.userId, friend_id: target.id });
  if (insErr && insErr.code !== "23505") return jsonError("요청하지 못했어요.", 500);
  return jsonNoStore({ status: "outgoing", username: target.username }, { status: 201 });
}

/** 받은 요청 수락/거절 ({ username, accept }) */
export async function PATCH(request: Request) {
  const g = await gate();
  if (g.denied) return g.denied;
  const { auth, admin } = g;
  const body = await request.json().catch(() => null);
  const target = await findUser(admin, body?.username);
  if (!target) return jsonError("그런 이름의 계정이 없어요.", 404);
  const q = body?.accept === true
    ? admin.from("friendships").update({ status: "accepted", accepted_at: new Date().toISOString() })
    : admin.from("friendships").delete();
  const { data, error } = await q.eq("user_id", target.id).eq("friend_id", auth.userId).eq("status", "pending").select("user_id");
  if (error) return jsonError("처리하지 못했어요.", 500);
  if (!data?.length) return jsonError("받은 요청이 없어요.", 404);
  return jsonNoStore({ status: body?.accept === true ? "friends" : "none" });
}

/** 친구 끊기 / 보낸 요청 취소 (?username=) */
export async function DELETE(request: NextRequest) {
  const g = await gate();
  if (g.denied) return g.denied;
  const { auth, admin } = g;
  const target = await findUser(admin, request.nextUrl.searchParams.get("username"));
  if (!target) return jsonError("그런 이름의 계정이 없어요.", 404);
  const { data, error } = await admin
    .from("friendships")
    .delete()
    .or(`and(user_id.eq.${auth.userId},friend_id.eq.${target.id}),and(user_id.eq.${target.id},friend_id.eq.${auth.userId},status.eq.accepted)`)
    .select("user_id");
  if (error) return jsonError("처리하지 못했어요.", 500);
  if (!data?.length) return jsonError("친구가 아니에요.", 404);
  return jsonNoStore({ status: "none" });
}
