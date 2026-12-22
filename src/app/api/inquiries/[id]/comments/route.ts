import { after } from "next/server";
import { getAuthInfo } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getAdmin } from "@/lib/server/admin";
import { jsonError, jsonNoStore } from "@/lib/server/http";
import { authorEmail, loadComments } from "@/lib/server/inquiryThread";
import { notifyAdmin, notifyUser } from "@/lib/server/notify";
import { commentMail } from "@/lib/inquiryMail";
import { INQUIRY_COMMENT_MAX_LENGTH, inquiryTitle } from "@/lib/inquiry";

// 댓글 도배 방지: 사람마다 10분에 10개 (인스턴스별)
const WINDOW_MS = 10 * 60_000;
const MAX_COMMENTS = 10;
const recent = new Map<string, number[]>();

/**
 * 문의 댓글 달기: { body }. 작성자 또는 관리자만.
 * - 작성자가 달면 다시 "답변 대기"가 되고 관리자에게 메일
 * - 관리자가 달면 "답변 완료" + 작성자에게 알림(배지·메일)
 */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const [{ id }, auth, adminUser, body] = await Promise.all([params, getAuthInfo(), getAdmin(), request.json().catch(() => null)]);
  const text = typeof body?.body === "string" ? body.body.trim() : "";
  if (!text) return jsonError("댓글을 적어 주세요.", 400);
  if (text.length > INQUIRY_COMMENT_MAX_LENGTH) return jsonError(`댓글은 ${INQUIRY_COMMENT_MAX_LENGTH}자까지 쓸 수 있어요.`, 400);

  const admin = createAdminClient();
  const { data: inquiry } = await admin
    .from("inquiries")
    .select("id, user_id, email, title, message, category, is_private")
    .eq("id", id)
    .maybeSingle<{ id: string; user_id: string; email: string | null; title: string | null; message: string; category: string; is_private: boolean }>();
  if (!inquiry) return jsonError("없는 문의예요.", 404);

  const isAuthor = !!auth && auth.userId === inquiry.user_id;
  const isAdmin = !!adminUser;
  if (!isAuthor && !isAdmin) return jsonError("작성자와 관리자만 댓글을 달 수 있어요.", 403);

  const who = isAdmin ? "admin" : auth!.userId;
  const now = Date.now();
  const times = (recent.get(who) ?? []).filter((t) => now - t < WINDOW_MS);
  if (times.length >= MAX_COMMENTS) return jsonError("댓글을 너무 자주 달았어요. 잠시 후 다시 해 주세요.", 429);
  recent.set(who, [...times, now]);

  // 관리자 화면에서 자기 문의에 다는 게 아니라면, 관리자 쿠키가 있으면 관리자 댓글
  const asAdmin = isAdmin && !isAuthor;
  const { error } = await admin.from("inquiry_comments").insert({ inquiry_id: id, user_id: auth?.userId ?? null, is_admin: asAdmin, body: text });
  if (error) return jsonError(error.code === "42P01" ? "댓글 기능을 준비 중이에요." : "댓글을 달지 못했어요.", error.code === "42P01" ? 503 : 500);

  const stamp = new Date().toISOString();
  await admin
    .from("inquiries")
    .update(asAdmin ? { status: "answered", last_admin_at: stamp, updated_at: stamp } : { status: "open", updated_at: stamp })
    .eq("id", id);

  const origin = process.env.NEXT_PUBLIC_SITE_URL || new URL(request.url).origin;
  const title = inquiryTitle(inquiry);
  after(async () => {
    const link = `${origin}/contact/${id}`;
    if (asAdmin) {
      const to = await authorEmail(admin, inquiry);
      if (to) await notifyUser(to, commentMail({ title, body: text, link, fromAdmin: true }));
    } else {
      await notifyAdmin(commentMail({ title, body: text, link: `${origin}/admin/inquiries`, fromAdmin: false }));
    }
  });

  return jsonNoStore({ comments: await loadComments(admin, id, auth?.userId ?? null) }, { status: 201 });
}
