import { createAdminClient } from "@/lib/supabase/admin";
import { requireAdminApi } from "@/lib/server/admin";
import { jsonError, jsonNoStore } from "@/lib/server/http";

/** 관리자 첫 화면 요약 숫자 */
export async function GET() {
  const { denied } = await requireAdminApi();
  if (denied) return denied;

  const admin = createAdminClient();
  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);
  const count = (q: PromiseLike<{ count: number | null; error: unknown }>) => q;

  const [players, today, won, hidden, open] = await Promise.all([
    count(admin.from("profiles").select("id", { count: "exact", head: true })),
    count(admin.from("games").select("id", { count: "exact", head: true }).gte("created_at", startOfDay.toISOString())),
    count(admin.from("games").select("id", { count: "exact", head: true }).eq("status", "won")),
    count(admin.from("games").select("id", { count: "exact", head: true }).eq("status", "won").eq("hidden", true)),
    count(admin.from("inquiries").select("id", { count: "exact", head: true }).eq("status", "open")),
  ]);
  if ([players, today, won, hidden, open].some((r) => r.error)) return jsonError("통계를 불러오지 못했어요.", 500);

  return jsonNoStore({
    playersTotal: players.count ?? 0,
    gamesToday: today.count ?? 0,
    wonTotal: won.count ?? 0,
    hiddenTotal: hidden.count ?? 0,
    openInquiries: open.count ?? 0,
  });
}
