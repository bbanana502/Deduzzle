import { getAuthInfo } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { jsonNoStore } from "@/lib/server/http";
import { puzzleStats } from "@/lib/server/puzzleStats";

type Row = { id: string; title: string; digit_count: number; hint_level: string; created_at: string; hidden: boolean; is_public?: boolean; kind?: string };

/** 내가 만든 문제 목록 (종류, 푼 사람 수 포함) */
export async function GET() {
  const auth = await getAuthInfo();
  if (!auth) return jsonNoStore({ puzzles: [] });
  const admin = createAdminClient();
  const load = (cols: string) => admin.from("custom_puzzles").select(cols).eq("creator_id", auth.userId).order("created_at", { ascending: false }).limit(50).returns<Row[]>();
  const base = "id, title, digit_count, hint_level, created_at, hidden";
  let { data, error } = await load(`${base}, is_public, kind`);
  if (error?.code === "42703") ({ data, error } = await load(`${base}, is_public`));
  if (error?.code === "42703") ({ data, error } = await load(base));
  if (error) return jsonNoStore({ puzzles: [] });
  const stats = await puzzleStats(admin, (data ?? []).map((p) => p.id));
  return jsonNoStore({
    puzzles: (data ?? []).map((p) => ({
      ...p,
      kind: p.kind ?? "number",
      is_public: !!p.is_public,
      players: stats.get(p.id)?.players ?? 0,
      solved: stats.get(p.id)?.solved ?? 0,
    })),
  });
}
