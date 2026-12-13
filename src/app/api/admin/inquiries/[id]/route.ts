import { createAdminClient } from "@/lib/supabase/admin";
import { requireAdminApi } from "@/lib/server/admin";
import { jsonError, jsonNoStore } from "@/lib/server/http";
import { INQUIRY_REPLY_MAX_LENGTH, type AdminInquiry } from "@/lib/inquiry";

/** 답변 달기 / 상태 바꾸기 ({ reply?, status? }). 답변을 달면 자동으로 "답변 완료" */
export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { denied } = await requireAdminApi();
  if (denied) return denied;
  const { id } = await params;
  const body = await request.json().catch(() => null);

  const now = new Date().toISOString();
  const patch: Record<string, unknown> = { updated_at: now };
  if (typeof body?.reply === "string") {
    const reply = body.reply.trim();
    if (reply.length > INQUIRY_REPLY_MAX_LENGTH) return jsonError(`답변은 ${INQUIRY_REPLY_MAX_LENGTH}자까지예요.`, 400);
    patch.reply = reply || null;
    patch.replied_at = reply ? now : null;
    patch.status = reply ? "answered" : "open";
  }
  if (body?.status === "open" || body?.status === "answered" || body?.status === "closed") patch.status = body.status;
  if (Object.keys(patch).length === 1) return jsonError("바꿀 내용이 없어요.", 400);

  const { data, error } = await createAdminClient()
    .from("inquiries")
    .update(patch)
    .eq("id", id)
    .select("id, nickname, email, category, message, status, reply, replied_at, created_at, updated_at")
    .maybeSingle<AdminInquiry>();
  if (error) return jsonError("저장하지 못했어요.", 500);
  if (!data) return jsonError("없는 문의예요.", 404);
  return jsonNoStore({ inquiry: data });
}
