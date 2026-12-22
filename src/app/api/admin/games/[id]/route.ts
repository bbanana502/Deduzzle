import { createAdminClient } from "@/lib/supabase/admin";
import { requireAdminApi } from "@/lib/server/admin";
import { jsonError, jsonNoStore } from "@/lib/server/http";

type Params = { params: Promise<{ id: string }> };

/** 리더보드에서 숨기기 / 다시 보이기 ({ hidden: boolean }) */
export async function PATCH(request: Request, { params }: Params) {
  const { denied } = await requireAdminApi();
  if (denied) return denied;
  const { id } = await params;
  const body = await request.json().catch(() => null);
  if (typeof body?.hidden !== "boolean") return jsonError("hidden 값이 필요해요.", 400);

  const { data, error } = await createAdminClient().from("games").update({ hidden: body.hidden }).eq("id", id).select("hidden").maybeSingle<{ hidden: boolean }>();
  if (error) return jsonError("바꾸지 못했어요.", 500);
  if (!data) return jsonError("없는 기록이에요.", 404);
  return jsonNoStore({ hidden: data.hidden });
}

/** 기록 완전히 삭제 (시도 기록도 함께 지워진다). 되돌릴 수 없다 */
export async function DELETE(_request: Request, { params }: Params) {
  const { denied } = await requireAdminApi();
  if (denied) return denied;
  const { id } = await params;
  const { data, error } = await createAdminClient().from("games").delete().eq("id", id).select("id");
  if (error) return jsonError("삭제하지 못했어요.", 500);
  if (!data?.length) return jsonError("없는 기록이에요.", 404);
  return new Response(null, { status: 204 });
}
