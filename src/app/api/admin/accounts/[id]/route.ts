import { createAdminClient } from "@/lib/supabase/admin";
import { requireAdminApi } from "@/lib/server/admin";
import { jsonError, jsonNoStore } from "@/lib/server/http";
import { removeAccount } from "@/lib/server/accounts";
import { computeStats, GAME_COLUMNS, GAME_COLUMNS_LEGACY, toRecord } from "@/lib/account";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * 계정 하나 자세히 (관리자 화면에서 보기): 계정 정보 · 통계 · 모든 게임 기록(미완료·숨김 포함) · 문의·만든 문제 수.
 * 일반 프로필(/u/이름)로 넘어가지 않고 관리자 화면 안에서 본다.
 */
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { admin: me, denied } = await requireAdminApi();
  if (denied) return denied;
  const { id } = await params;
  if (!UUID.test(id)) return jsonError("잘못된 계정이에요.", 400);
  const admin = createAdminClient();
  const { data: u } = await admin.auth.admin.getUserById(id);
  if (!u.user) return jsonError("없는 계정이에요.", 404);

  const load = (cols: string) => admin.from("games").select(cols).eq("user_id", id).order("created_at", { ascending: false }).limit(2000);
  let { data: rows, error } = await load(`${GAME_COLUMNS}, hidden, daily_day, challenge_of, custom_id`);
  if (error?.code === "42703") ({ data: rows, error } = await load(`${GAME_COLUMNS_LEGACY}, hidden`));
  const [{ data: profile }, { count: inquiries }, { count: puzzles }] = await Promise.all([
    admin.from("profiles").select("username, nickname").eq("id", id).maybeSingle<{ username: string | null; nickname: string | null }>(),
    admin.from("inquiries").select("id", { count: "exact", head: true }).eq("user_id", id),
    admin.from("custom_puzzles").select("id", { count: "exact", head: true }).eq("creator_id", id),
  ]);
  type Extra = { hidden?: boolean; daily_day?: string | null; challenge_of?: string | null; custom_id?: string | null };
  const list = (rows ?? []) as unknown as (Parameters<typeof toRecord>[0] & Extra)[];
  const records = list.map(toRecord);
  return jsonNoStore({
    account: {
      id,
      kind: u.user.is_anonymous ? "guest" : "google",
      username: profile?.username ?? null,
      nickname: profile?.nickname ?? null,
      email: u.user.is_anonymous ? null : u.user.email ?? null,
      isMe: id === me.userId,
      createdAt: u.user.created_at,
      lastSignInAt: u.user.last_sign_in_at ?? null,
      inquiries: inquiries ?? 0,
      puzzles: puzzles ?? 0,
    },
    stats: computeStats(records),
    games: records.slice(0, 300).map((g, i) => ({
      ...g,
      hidden: !!list[i].hidden,
      source: list[i].custom_id ? "custom" : list[i].challenge_of ? "challenge" : list[i].daily_day ? "daily" : null,
    })),
  });
}

/** 계정 하나 완전 삭제 (게임·문의 기록 포함). 지금 관리자로 로그인해 있는 계정만 지울 수 없다 (메일이 같은 계정은 지워도 Google로 다시 로그인하면 새로 생긴다) */
export async function DELETE(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { admin: me, denied } = await requireAdminApi();
  if (denied) return denied;
  const { id } = await params;
  if (!UUID.test(id)) return jsonError("잘못된 계정이에요.", 400);
  if (id === me.userId) return jsonError("지금 로그인한 관리자 계정은 지울 수 없어요.", 400);

  const admin = createAdminClient();
  const { data } = await admin.auth.admin.getUserById(id);
  if (!data.user) return jsonError("없는 계정이에요.", 404);
  const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  if (!data.user.is_anonymous && adminEmail && data.user.email?.toLowerCase() === adminEmail) return jsonError("관리자 계정은 고정이라 지울 수 없어요.", 400);
  if (!(await removeAccount(admin, id))) return jsonError("계정을 지우지 못했어요.", 500);
  return jsonNoStore({ removed: true });
}
