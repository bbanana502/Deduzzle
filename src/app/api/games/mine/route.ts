import { getUserId } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { jsonError, jsonNoStore } from "@/lib/server/http";

/** 내 최근 게임 10판 (문의에 게임 기록을 붙일 때 고르는 목록). 게스트도 쓸 수 있다 */
export async function GET() {
  const userId = await getUserId();
  if (!userId) return jsonNoStore({ games: [] });
  const { data, error } = await createAdminClient()
    .from("games")
    .select("id, digit_count, hint_level, status, score, created_at")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(10);
  if (error) return jsonError("게임 기록을 불러오지 못했어요.", 500);
  return jsonNoStore({
    games: (data ?? []).map((g) => ({ ...g, score: g.score === null ? null : Number(g.score) })),
  });
}
