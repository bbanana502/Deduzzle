import type { NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireAdminApi } from "@/lib/server/admin";
import { jsonError, jsonNoStore } from "@/lib/server/http";
import { removeAccount } from "@/lib/server/accounts";

const GUEST_CLEANUP_DAYS = 7;

type AuthUser = { id: string; email?: string; is_anonymous?: boolean; created_at: string; last_sign_in_at?: string | null; app_metadata?: { provider?: string; role?: string } };

/** 모든 로그인 사용자 (Supabase Auth, 200명씩) */
async function listAuthUsers(admin: ReturnType<typeof createAdminClient>) {
  const users: AuthUser[] = [];
  for (let page = 1; page <= 50; page++) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 200 });
    if (error) throw error;
    users.push(...(data.users as AuthUser[]));
    if (data.users.length < 200) break;
  }
  return users;
}

/**
 * 계정 목록: Google 계정과 게스트(익명)를 함께. 계정 이름 · 이메일 · 판 수 · 푼 판 · 최고 점수 · 마지막 활동.
 * ?kind=google|guest|all, ?q= (이름·이메일 검색)
 */
export async function GET(request: NextRequest) {
  const { admin: me, denied } = await requireAdminApi();
  if (denied) return denied;
  const admin = createAdminClient();
  const sp = request.nextUrl.searchParams;
  const kind = sp.get("kind");
  const q = sp.get("q")?.trim().toLowerCase().slice(0, 60);

  try {
    const [users, { data: profiles }, { data: games }] = await Promise.all([
      listAuthUsers(admin),
      admin.from("profiles").select("id, username, nickname"),
      admin.from("games").select("user_id, status, score, created_at").limit(20000),
    ]);
    const prof = new Map((profiles ?? []).map((p) => [p.id as string, p as { username: string | null; nickname: string | null }]));
    const stats = new Map<string, { played: number; won: number; best: number | null; lastPlayed: string | null }>();
    for (const g of games ?? []) {
      const s = stats.get(g.user_id) ?? { played: 0, won: 0, best: null, lastPlayed: null };
      s.played++;
      if (g.status === "won") {
        s.won++;
        s.best = Math.max(s.best ?? 0, Number(g.score));
      }
      if (!s.lastPlayed || g.created_at > s.lastPlayed) s.lastPlayed = g.created_at;
      stats.set(g.user_id, s);
    }

    // 관리자 Google 계정(ADMIN_EMAIL)은 고정: 일반 계정 목록·개수에서 빼고 따로 돌려준다
    const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
    const isFixedAdmin = (u: AuthUser) => !u.is_anonymous && !!adminEmail && u.email?.toLowerCase() === adminEmail;
    const adminUser = users.find(isFixedAdmin);

    const all = users.filter((u) => !isFixedAdmin(u)).map((u) => {
      const p = prof.get(u.id);
      const s = stats.get(u.id) ?? { played: 0, won: 0, best: null, lastPlayed: null };
      return {
        id: u.id,
        kind: u.is_anonymous ? ("guest" as const) : ("google" as const),
        username: p?.username ?? null,
        nickname: p?.nickname ?? null,
        email: u.is_anonymous ? null : u.email ?? null,
        // 메일이 같다고 관리자가 아니다(비밀번호까지 통과해야 함). 지금 관리자로 로그인해 있는 바로 그 계정만 표시·삭제 금지
        isMe: u.id === me.userId,
        createdAt: u.created_at,
        lastSignInAt: u.last_sign_in_at ?? null,
        ...s,
      };
    });

    const cutoff = Date.now() - GUEST_CLEANUP_DAYS * 86_400_000;
    const counts = {
      all: all.length,
      google: all.filter((a) => a.kind === "google").length,
      guest: all.filter((a) => a.kind === "guest").length,
      // 정리해도 되는 게스트: 기록이 하나도 없고 만든 지 7일 지남
      emptyGuests: all.filter((a) => a.kind === "guest" && a.played === 0 && Date.parse(a.createdAt) < cutoff).length,
    };
    const list = all
      .filter((a) => (kind === "google" || kind === "guest" ? a.kind === kind : true))
      .filter((a) => !q || [a.username, a.nickname, a.email].some((v) => v?.toLowerCase().includes(q)))
      .sort((a, b) => (b.lastPlayed ?? b.createdAt).localeCompare(a.lastPlayed ?? a.createdAt));
    return jsonNoStore({
      accounts: list,
      counts,
      guestCleanupDays: GUEST_CLEANUP_DAYS,
      admin: adminUser ? { email: adminUser.email ?? null, lastSignInAt: adminUser.last_sign_in_at ?? null } : null,
    });
  } catch {
    return jsonError("계정 목록을 불러오지 못했어요.", 500);
  }
}

/** 기록 없는 오래된 게스트 정리: 게임을 한 판도 안 했고 만든 지 7일 지난 익명 계정만 */
export async function DELETE() {
  const { denied } = await requireAdminApi();
  if (denied) return denied;
  const admin = createAdminClient();
  try {
    const [users, { data: games }] = await Promise.all([listAuthUsers(admin), admin.from("games").select("user_id").limit(20000)]);
    const played = new Set((games ?? []).map((g) => g.user_id as string));
    const cutoff = Date.now() - GUEST_CLEANUP_DAYS * 86_400_000;
    const targets = users.filter((u) => u.is_anonymous && !played.has(u.id) && Date.parse(u.created_at) < cutoff);
    let removed = 0;
    for (const u of targets) if (await removeAccount(admin, u.id)) removed++;
    return jsonNoStore({ removed });
  } catch {
    return jsonError("정리하지 못했어요.", 500);
  }
}
