import { createAdminClient } from "@/lib/supabase/admin";
import { requireAdminApi } from "@/lib/server/admin";
import { jsonError, jsonNoStore } from "@/lib/server/http";
import { dailyCounts, kstDay, lastDays } from "@/lib/dashboard";

const DAYS = 14;

type Game = { created_at: string; status: string; digit_count: number; hint_level: "few" | "normal" | "many" | null; score: number | null; user_id: string };

/** 관리자 대시보드: 숫자 카드 + 최근 14일 그래프 + 자릿수·힌트 양 분포 + 최근 문의 */
export async function GET() {
  const { denied } = await requireAdminApi();
  if (denied) return denied;

  const admin = createAdminClient();
  const days = lastDays(DAYS);
  const since = new Date(Date.now() - DAYS * 86_400_000).toISOString();
  const head = { count: "exact" as const, head: true };

  const [players, games, won, hidden, open, recent, wonRows, inquiries] = await Promise.all([
    admin.from("profiles").select("id", head).not("username", "is", null),
    admin.from("games").select("id", head),
    admin.from("games").select("id", head).eq("status", "won"),
    admin.from("games").select("id", head).eq("status", "won").eq("hidden", true),
    admin.from("inquiries").select("id", head).eq("status", "open"),
    admin.from("games").select("created_at, status, digit_count, hint_level, score, user_id").gte("created_at", since).limit(10000).returns<Game[]>(),
    admin.from("games").select("digit_count, hint_level, score").eq("status", "won").eq("hidden", false).limit(10000).returns<Pick<Game, "digit_count" | "hint_level" | "score">[]>(),
    admin.from("inquiries").select("id, title, message, category, status, created_at").order("created_at", { ascending: false }).limit(5),
  ]);
  if ([players, games, won, recent, wonRows].some((r) => r.error)) return jsonError("대시보드를 불러오지 못했어요.", 500);

  const recentRows = recent.data ?? [];
  const today = kstDay(new Date());
  const todayRows = recentRows.filter((r) => kstDay(r.created_at) === today);
  const activeToday = new Set(todayRows.map((r) => r.user_id)).size;
  const scores = (wonRows.data ?? []).map((r) => Number(r.score)).filter((n) => Number.isFinite(n));

  const byDigits = new Map<number, number>();
  const byLevel = { few: 0, normal: 0, many: 0 };
  for (const r of wonRows.data ?? []) {
    byDigits.set(r.digit_count, (byDigits.get(r.digit_count) ?? 0) + 1);
    byLevel[r.hint_level ?? "few"]++;
  }

  return jsonNoStore({
    kpis: {
      players: players.count ?? 0,
      games: games.count ?? 0,
      won: won.count ?? 0,
      hidden: hidden.count ?? 0,
      openInquiries: open.count ?? 0,
      gamesToday: todayRows.length,
      wonToday: todayRows.filter((r) => r.status === "won").length,
      activeToday,
      averageScore: scores.length ? Math.round((scores.reduce((a, b) => a + b, 0) / scores.length) * 100) / 100 : null,
    },
    daily: dailyCounts(recentRows, days),
    byDigits: [...byDigits.entries()].sort((a, b) => a[0] - b[0]).map(([digits, count]) => ({ digits, count })),
    byLevel,
    recentInquiries: inquiries.data ?? [],
  });
}
