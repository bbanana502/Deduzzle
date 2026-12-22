import { getAuthInfo } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { jsonError, jsonNoStore } from "@/lib/server/http";
import { ENGINES } from "@/lib/variants";
import { VARIANT_COLS, type VariantRow } from "@/lib/server/variantGames";

/** 포기하고 정답 보기 (점수 없음) */
export async function POST(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const auth = await getAuthInfo();
  if (!auth) return jsonError("로그인이 필요합니다.", 401);
  const admin = createAdminClient();
  const { data: g } = await admin.from("variant_games").select(VARIANT_COLS).eq("id", id).eq("user_id", auth.userId).maybeSingle<VariantRow>();
  if (!g) return jsonError("없는 판이에요.", 404);
  if (g.status === "playing") await admin.from("variant_games").update({ status: "abandoned", finished_at: new Date().toISOString() }).eq("id", id).eq("status", "playing");
  return jsonNoStore({ answer: ENGINES[g.kind].reveal(g.puzzle, g.secret) });
}
