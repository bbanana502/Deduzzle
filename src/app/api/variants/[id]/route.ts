import { getAuthInfo } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { jsonError, jsonNoStore } from "@/lib/server/http";
import { ENGINES } from "@/lib/variants";
import { publicGame, VARIANT_COLS, type VariantRow } from "@/lib/server/variantGames";

/** 내 판 불러오기 (새로고침·이어 하기) */
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const auth = await getAuthInfo();
  if (!auth) return jsonError("로그인이 필요합니다.", 401);
  const { data: g } = await createAdminClient().from("variant_games").select(VARIANT_COLS).eq("id", id).eq("user_id", auth.userId).maybeSingle<VariantRow>();
  if (!g) return jsonError("없는 판이에요.", 404);
  return jsonNoStore(publicGame(g, g.status === "playing" ? undefined : ENGINES[g.kind].reveal(g.puzzle, g.secret)));
}
