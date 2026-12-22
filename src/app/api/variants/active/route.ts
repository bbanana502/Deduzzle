import type { NextRequest } from "next/server";
import { getAuthInfo } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { jsonNoStore } from "@/lib/server/http";
import { isKind, publicGame, VARIANT_COLS, type VariantRow } from "@/lib/server/variantGames";

/** 이 종류로 풀던 판 (하루 안) — 이어 하기 */
export async function GET(request: NextRequest) {
  const kind = request.nextUrl.searchParams.get("kind");
  const auth = await getAuthInfo();
  if (!auth || !isKind(kind)) return jsonNoStore({ game: null });
  const since = new Date(Date.now() - 86_400_000).toISOString();
  const { data } = await createAdminClient()
    .from("variant_games")
    .select(VARIANT_COLS)
    .eq("user_id", auth.userId)
    .eq("kind", kind)
    .eq("status", "playing")
    .gte("created_at", since)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle<VariantRow>();
  return jsonNoStore({ game: data ? publicGame(data) : null });
}
