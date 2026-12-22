import { getAuthInfo } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { jsonNoStore } from "@/lib/server/http";

/** 내가 만든 문제 목록 (푼 사람 수 포함) */
export async function GET() {
  const auth = await getAuthInfo();
  if (!auth) return jsonNoStore({ puzzles: [] });
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("custom_puzzles")
    .select("id, title, digit_count, hint_level, created_at")
    .eq("creator_id", auth.userId)
    .eq("hidden", false)
    .order("created_at", { ascending: false })
    .limit(50);
  if (error) return jsonNoStore({ puzzles: [] });
  const ids = (data ?? []).map((p) => p.id);
  const { data: games } = ids.length ? await admin.from("games").select("custom_id, status").in("custom_id", ids) : { data: [] as { custom_id: string; status: string }[] };
  return jsonNoStore({
    puzzles: (data ?? []).map((p) => ({
      ...p,
      players: (games ?? []).filter((g) => g.custom_id === p.id).length,
      solved: (games ?? []).filter((g) => g.custom_id === p.id && g.status === "won").length,
    })),
  });
}
