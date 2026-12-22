import { after } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { notifyUser } from "@/lib/server/notify";
import { replyMail } from "@/lib/inquiryMail";
import { requireAdminApi } from "@/lib/server/admin";
import { jsonError, jsonNoStore } from "@/lib/server/http";
import { INQUIRY_REPLY_MAX_LENGTH, inquiryTitle, type AdminInquiry } from "@/lib/inquiry";

/**
 * 답변 달기 / 상태 바꾸기 / 비밀글로 돌리기 ({ reply?, status?, isPrivate: true }).
 * 답변을 달면 자동으로 "답변 완료". 공개글에 개인정보가 적혀 있을 때를 위해 관리자는 비밀글로만 돌릴 수 있다
 * (작성자가 비밀로 올린 글을 관리자가 공개하지는 못한다).
 */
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
    // 작성자 알림 배지 기준 시각 (0011 마이그레이션 전이면 아래에서 빼고 다시 저장)
    if (reply) patch.last_admin_at = now;
  }
  if (body?.status === "open" || body?.status === "answered") patch.status = body.status;
  if (body?.isPrivate === true) patch.is_private = true;
  if (Object.keys(patch).length === 1) return jsonError("바꿀 내용이 없어요.", 400);

  const admin = createAdminClient();
  const save = (p: Record<string, unknown>) => admin
    .from("inquiries")
    .update(p)
    .eq("id", id)
    .select("id, user_id, nickname, email, category, title, message, status, reply, replied_at, is_private, created_at, updated_at")
    .maybeSingle<AdminInquiry & { user_id: string }>();
  let { data: row, error } = await save(patch);
  if (error?.code === "PGRST204" || error?.code === "42703") {
    const { last_admin_at: _skip, ...rest } = patch;
    void _skip;
    ({ data: row, error } = await save(rest));
  }
  if (error) return jsonError("저장하지 못했어요.", 500);
  if (!row) return jsonError("없는 문의예요.", 404);
  const { user_id: userId, ...data } = row;

  // 새 답변이면 문의한 사람에게 메일. 받는 사람은 문의마다 자동으로 정해진다:
  // 문의할 때 적은 "답장 받을 이메일" → 없으면 그 사람이 로그인한 Google 계정 메일 (게스트는 메일이 없어 사이트 안 알림만)
  const newReply = typeof patch.reply === "string" && patch.reply;
  if (newReply) {
    const origin = process.env.NEXT_PUBLIC_SITE_URL || new URL(request.url).origin;
    after(async () => {
      let to = data.email;
      if (!to) {
        const { data: u } = await admin.auth.admin.getUserById(userId);
        to = u.user && !u.user.is_anonymous ? u.user.email ?? null : null;
      }
      if (to) await notifyUser(to, replyMail({ title: inquiryTitle(data), reply: newReply, boardUrl: `${origin}/contact?tab=mine` }));
    });
  }
  return jsonNoStore({ inquiry: data });
}
