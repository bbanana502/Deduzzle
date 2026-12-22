import { getAuthInfo } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { jsonError, jsonNoStore } from "@/lib/server/http";
import { isInquiryCategory, toBoardInquiry, validateInquiry, type InquiryRow } from "@/lib/inquiry";

const COLUMNS = "id, user_id, nickname, category, message, status, reply, replied_at, is_private, created_at, game_id, attachments, title";

/**
 * 내 문의 고치기: { title, message, category?, isPrivate? }
 * 관리자가 "해결"(closed) 처리한 문의는 더 이상 고칠 수 없다.
 */
export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const [{ id }, auth, body] = await Promise.all([params, getAuthInfo(), request.json().catch(() => null)]);
  if (!auth) return jsonError("로그인이 필요합니다.", 401);

  const admin = createAdminClient();
  const { data: row } = await admin.from("inquiries").select("user_id, status, title").eq("id", id).maybeSingle<{ user_id: string; status: string; title: string | null }>();
  if (!row || row.user_id !== auth.userId) return jsonError("문의를 찾을 수 없어요.", 404);
  if (row.status === "closed") return jsonError("해결된 문의라 더 이상 고칠 수 없어요.", 409);

  const title = typeof body?.title === "string" ? body.title : "";
  const message = typeof body?.message === "string" ? body.message : "";
  const invalid = validateInquiry({ title, message, email: "" });
  if (invalid) return jsonError(invalid, 400);

  const patch: Record<string, unknown> = { title: title.trim(), message: message.trim(), updated_at: new Date().toISOString() };
  if (isInquiryCategory(body?.category)) patch.category = body.category;
  if (typeof body?.isPrivate === "boolean") patch.is_private = body.isPrivate;

  // 고치는 사이에 관리자가 해결 처리했으면 반영하지 않는다
  const { data, error } = await admin
    .from("inquiries")
    .update(patch)
    .eq("id", id)
    .eq("user_id", auth.userId)
    .neq("status", "closed")
    .select(COLUMNS)
    .maybeSingle<InquiryRow>();
  if (error) return jsonError("문의를 고치지 못했어요.", 500);
  if (!data) return jsonError("해결된 문의라 더 이상 고칠 수 없어요.", 409);
  return jsonNoStore({ inquiry: toBoardInquiry(data, auth.userId) });
}
