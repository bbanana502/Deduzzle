import { getAuthInfo } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { jsonError, jsonNoStore } from "@/lib/server/http";

/** 좋아요 누르기/취소 ({ like: boolean }). 내가 만든 문제에는 못 누른다 */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [auth, body] = await Promise.all([getAuthInfo(), request.json().catch(() => null)]);
  if (!auth) return jsonError("로그인이 필요합니다.", 401);
  const admin = createAdminClient();
  const { data: p } = await admin.from("custom_puzzles").select("creator_id, hidden").eq("id", id).maybeSingle<{ creator_id: string; hidden: boolean }>();
  if (!p || p.hidden) return jsonError("없는 문제예요.", 404);
  if (p.creator_id === auth.userId) return jsonError("내 문제에는 좋아요를 누를 수 없어요.", 403);
  const like = body?.like !== false;
  const { error } = like
    ? await admin.from("puzzle_likes").upsert({ puzzle_id: id, user_id: auth.userId }, { onConflict: "puzzle_id,user_id", ignoreDuplicates: true })
    : await admin.from("puzzle_likes").delete().eq("puzzle_id", id).eq("user_id", auth.userId);
  if (error) return jsonError("반영하지 못했어요.", 500);
  const { count } = await admin.from("puzzle_likes").select("user_id", { count: "exact", head: true }).eq("puzzle_id", id);
  return jsonNoStore({ liked: like, likes: count ?? 0 });
}
