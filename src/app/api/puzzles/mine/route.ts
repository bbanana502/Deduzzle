import { getAuthInfo } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { jsonNoStore } from "@/lib/server/http";

/** 내가 만든 문제 목록 (푼 사람 수 포함) */
export async function GET() {
  const auth = await getAuthInfo();
  if (!auth) return jsonNoStore({ puzzles: [] });
  const admin = createAdminClient();
  const load = (cols: string) => admin.from("custom_puzzles").select(cols).eq("creator_id", auth.userId).order("created_at", { ascending: false }).limit(50);
  let { data, error } = await load("id, title, digit_count, hint_level, created_at, hidden, is_public").returns<{ id: string; title: string; digit_count: number; hint_level: string; created_at: string; hidden: boolean; is_public?: boolean }[]>();
  if (error?.code === "42703") ({ data, error } = await load("id, title, digit_count, hint_level, created_at, hidden").returns<{ id: string; title: string; digit_count: number; hint_level: string; created_at: string; hidden: boolean; is_public?: boolean }[]>());
  if (error) return jsonNoStore({ puzzles: [] });
  const ids = (data ?? []).map((p) => p.id);
  const { data: games } = ids.length ? await admin.from("games").select("custom_id, status").in("custom_id", ids) : { data: [] as { custom_id: string; status: string }[] };
  return jsonNoStore({
    puzzles: (data ?? []).map((p) => ({
      ...p,
      is_public: !!p.is_public,
      players: (games ?? []).filter((g) => g.custom_id === p.id).length,
      solved: (games ?? []).filter((g) => g.custom_id === p.id && g.status === "won").length,
    })),
  });
}
