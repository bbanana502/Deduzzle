import { getAuthInfo } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getAdmin } from "@/lib/server/admin";
import { jsonError, jsonNoStore } from "@/lib/server/http";
import { loadComments } from "@/lib/server/inquiryThread";
import { isInquiryCategory, toBoardInquiry, validateInquiry, type InquiryRow } from "@/lib/inquiry";

const COLUMNS = "id, user_id, nickname, category, message, status, reply, replied_at, is_private, created_at, game_id, attachments, title";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * 문의 하나 + 댓글. 공개글은 누구나, 비밀글은 작성자와 관리자만 내용을 본다.
 * canEdit: 작성자이고 아직 답변이 없을 때 / canComment: 작성자 또는 관리자
 */
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!UUID.test(id)) return jsonError("없는 문의예요.", 404);
  const [auth, adminUser] = await Promise.all([getAuthInfo(), getAdmin()]);
  const viewerId = auth?.userId ?? null;
  const admin = createAdminClient();
  const { data: row } = await admin.from("inquiries").select(COLUMNS).eq("id", id).maybeSingle<InquiryRow>();
  if (!row) return jsonError("없는 문의예요.", 404);

  const mine = viewerId !== null && row.user_id === viewerId;
  const isAdmin = !!adminUser;
  // 관리자는 비밀글도 내용까지 본다 (작성자로 간주해서 풀어 보낸다)
  const inquiry = toBoardInquiry(row, isAdmin && !mine ? row.user_id : viewerId);
  const visible = !row.is_private || mine || isAdmin;
  return jsonNoStore({
    inquiry: { ...inquiry, mine },
    comments: visible ? await loadComments(admin, id, viewerId) : [],
    canEdit: mine && !row.reply,
    canComment: mine || isAdmin,
    viewerIsAdmin: isAdmin,
  });
}

/**
 * 내 문의 고치기: { title, message, category?, isPrivate? }
 * 관리자 답변이 달린 뒤에는 고칠 수 없다 (그 뒤로는 댓글로 이어서).
 */
export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const [{ id }, auth, body] = await Promise.all([params, getAuthInfo(), request.json().catch(() => null)]);
  if (!auth) return jsonError("로그인이 필요합니다.", 401);

  const admin = createAdminClient();
  const { data: row } = await admin.from("inquiries").select("user_id, reply").eq("id", id).maybeSingle<{ user_id: string; reply: string | null }>();
  if (!row || row.user_id !== auth.userId) return jsonError("문의를 찾을 수 없어요.", 404);
  if (row.reply) return jsonError("답변이 달린 문의는 고칠 수 없어요. 댓글로 남겨 주세요.", 409);

  const title = typeof body?.title === "string" ? body.title : "";
  const message = typeof body?.message === "string" ? body.message : "";
  const invalid = validateInquiry({ title, message, email: "" });
  if (invalid) return jsonError(invalid, 400);

  const patch: Record<string, unknown> = { title: title.trim(), message: message.trim(), updated_at: new Date().toISOString() };
  if (isInquiryCategory(body?.category)) patch.category = body.category;
  if (typeof body?.isPrivate === "boolean") patch.is_private = body.isPrivate;

  // 고치는 사이에 답변이 달렸으면 반영하지 않는다
  const { data, error } = await admin
    .from("inquiries")
    .update(patch)
    .eq("id", id)
    .eq("user_id", auth.userId)
    .is("reply", null)
    .select(COLUMNS)
    .maybeSingle<InquiryRow>();
  if (error) return jsonError("문의를 고치지 못했어요.", 500);
  if (!data) return jsonError("답변이 달린 문의는 고칠 수 없어요. 댓글로 남겨 주세요.", 409);
  return jsonNoStore({ inquiry: toBoardInquiry(data, auth.userId) });
}
