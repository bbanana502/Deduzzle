import { getUserId } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { jsonError, jsonNoStore } from "@/lib/server/http";

/** 포기하고 정답 보기: 점수 없이 끝난 판(abandoned)으로 바꾸고 정답을 돌려준다. 이미 포기한 판이면 정답만 다시 */
export async function POST(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const userId = await getUserId();
  if (!userId) return jsonError("로그인이 필요합니다.", 401);
  const admin = createAdminClient();
  const { data: g } = await admin.from("games").select("user_id, status, answer").eq("id", id).maybeSingle<{ user_id: string; status: string; answer: number[] }>();
  if (!g || g.user_id !== userId) return jsonError("게임을 찾을 수 없습니다.", 404);
  if (g.status === "won") return jsonError("이미 맞힌 판이에요.", 409);
  if (g.status === "playing") {
    await admin.from("games").update({ status: "abandoned", board: null }).eq("id", id).eq("status", "playing");
  }
  return jsonNoStore({ answer: g.answer });
}
