import { createAdminClient } from "@/lib/supabase/admin";
import { requireAdminApi } from "@/lib/server/admin";
import { jsonError, jsonNoStore } from "@/lib/server/http";
import { puzzleStats } from "@/lib/server/puzzleStats";

type Row = { id: string; title: string; message: string | null; creator_name: string; digit_count: number; hint_level: string; is_public: boolean; hidden: boolean; created_at: string };

/** 문제 관리: 모든 만든 문제 (신고 많은 순 → 최신 순) + 신고 사유 */
export async function GET() {
  const { denied } = await requireAdminApi();
  if (denied) return denied;
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("custom_puzzles")
    .select("id, title, message, creator_name, digit_count, hint_level, is_public, hidden, created_at")
    .order("created_at", { ascending: false })
    .limit(500)
    .returns<Row[]>();
  if (error) return jsonError(error.code === "42703" ? "0014 마이그레이션을 실행해 주세요." : "불러오지 못했어요.", 503);
  const ids = (data ?? []).map((p) => p.id);
  const [stats, { data: reasons }] = await Promise.all([
    puzzleStats(admin, ids),
    ids.length ? admin.from("puzzle_reports").select("puzzle_id, reason, created_at").in("puzzle_id", ids).not("reason", "is", null).order("created_at", { ascending: false }).limit(2000) : Promise.resolve({ data: [] }),
  ]);
  const items = (data ?? []).map((p) => {
    const s = stats.get(p.id)!;
    return { ...p, players: s.players, solved: s.solved, likes: s.likes, reports: s.reports, reasons: (reasons ?? []).filter((r) => r.puzzle_id === p.id).map((r) => r.reason as string).slice(0, 5) };
  });
  items.sort((a, b) => b.reports - a.reports || b.created_at.localeCompare(a.created_at));
  return jsonNoStore({ items });
}
