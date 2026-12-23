import { getAuthInfo } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { jsonError, jsonNoStore } from "@/lib/server/http";
import { ENGINES } from "@/lib/variants";
import { isExpired } from "@/lib/server/playTtl";
import { publicGame, VARIANT_COLS, type VariantRow } from "@/lib/server/variantGames";

/** 내 판 불러오기 (새로고침·이어 하기) */
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const auth = await getAuthInfo();
  if (!auth) return jsonError("로그인이 필요합니다.", 401);
  const admin = createAdminClient();
  const { data: g } = await admin.from("variant_games").select(VARIANT_COLS).eq("id", id).eq("user_id", auth.userId).maybeSingle<VariantRow>();
  if (!g) return jsonError("없는 판이에요.", 404);
  // 하루 넘게 손대지 않은 판은 끝난 판으로 (포기와 같이 정답을 보여준다)
  if (g.status === "playing" && isExpired(g)) {
    const finished_at = new Date().toISOString();
    await admin.from("variant_games").update({ status: "abandoned", finished_at }).eq("id", id).eq("status", "playing");
    Object.assign(g, { status: "abandoned", finished_at });
  }
  return jsonNoStore(publicGame(g, g.status === "playing" ? undefined : ENGINES[g.kind].reveal(g.puzzle, g.secret)));
}
