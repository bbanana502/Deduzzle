import { createAdminClient } from "@/lib/supabase/admin";
import { requireAdminApi } from "@/lib/server/admin";
import { jsonError, jsonNoStore } from "@/lib/server/http";

/** 문제 숨기기/되돌리기 ({ hidden }). 되돌리면 신고도 비운다 */
export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { denied } = await requireAdminApi();
  if (denied) return denied;
  const { id } = await params;
  const body = await request.json().catch(() => null);
  if (typeof body?.hidden !== "boolean") return jsonError("바꿀 내용이 없어요.", 400);
  const admin = createAdminClient();
  const { data, error } = await admin.from("custom_puzzles").update({ hidden: body.hidden }).eq("id", id).select("id");
  if (error) return jsonError("바꾸지 못했어요.", 500);
  if (!data?.length) return jsonError("없는 문제예요.", 404);
  if (!body.hidden) await admin.from("puzzle_reports").delete().eq("puzzle_id", id);
  return jsonNoStore({ hidden: body.hidden });
}
