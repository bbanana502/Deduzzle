import { getAuthInfo } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { jsonError, jsonNoStore } from "@/lib/server/http";
import { ENGINES } from "@/lib/variants";
import { expireStaleGames } from "@/lib/server/playTtl";
import { displayName, isKind, isLevel, publicGame, VARIANT_COLS, type VariantRow } from "@/lib/server/variantGames";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * 새 퍼즐 종류 시작: { kind, level, nickname? } 또는 만든 문제 { customId, nickname? }
 * 만든 문제는 한 사람이 한 번, 출제자는 못 푼다.
 */
export async function POST(request: Request) {
  const [auth, body] = await Promise.all([getAuthInfo(), request.json().catch(() => null)]);
  if (!auth) return jsonError("로그인이 필요합니다.", 401);
  const admin = createAdminClient();
  const expiring = expireStaleGames(admin, auth.userId);
  const customId = typeof body?.customId === "string" && UUID.test(body.customId) ? body.customId : null;

  let kind = body?.kind;
  let level = body?.level;
  let puzzle: unknown;
  let secret: unknown;

  if (customId) {
    const { data: c } = await admin
      .from("custom_puzzles")
      .select("creator_id, hidden, kind, hint_level, puzzle, secret")
      .eq("id", customId)
      .maybeSingle<{ creator_id: string; hidden: boolean; kind: string; hint_level: string; puzzle: unknown; secret: unknown }>();
    if (!c || c.hidden || !isKind(c.kind)) return jsonError("없는 문제예요.", 404);
    if (c.creator_id === auth.userId) return jsonError("내가 만든 문제는 풀 수 없어요. 친구에게 링크를 보내 보세요.", 403);
    await expiring;
    const { data: prev } = await admin.from("variant_games").select("id, status").eq("user_id", auth.userId).eq("custom_id", customId).maybeSingle<{ id: string; status: string }>();
    if (prev) return Response.json({ error: "이미 푼 문제예요.", existingGameId: prev.id, existingStatus: prev.status }, { status: 409 });
    kind = c.kind;
    level = isLevel(c.hint_level) ? c.hint_level : "normal";
    puzzle = c.puzzle;
    secret = c.secret;
  } else {
    if (!isKind(kind) || !isLevel(level)) return jsonError("퍼즐 종류와 난이도를 골라 주세요.", 400);
    try {
      ({ puzzle, secret } = ENGINES[kind].generate(level));
    } catch {
      return jsonError("문제를 만들지 못했어요. 다시 시도해 주세요.", 500);
    }
    // 같은 종류로 풀던 판은 그만둔 것으로 (한 종류에 진행 중인 판은 하나)
    await admin.from("variant_games").update({ status: "abandoned", finished_at: new Date().toISOString() }).eq("user_id", auth.userId).eq("kind", kind).eq("status", "playing").is("custom_id", null);
  }

  await expiring;
  const { data, error } = await admin
    .from("variant_games")
    .insert({ user_id: auth.userId, nickname: await displayName(admin, auth.userId, body?.nickname, auth.isAnonymous), kind, level, puzzle, secret, custom_id: customId })
    .select(VARIANT_COLS)
    .single<VariantRow>();
  if (error?.code === "42P01") return jsonError("새 퍼즐을 준비 중이에요.", 503);
  if (error?.code === "23505") return jsonError("이미 푼 문제예요.", 409);
  if (error || !data) return jsonError("시작하지 못했어요.", 500);
  return jsonNoStore(publicGame(data), { status: 201 });
}
