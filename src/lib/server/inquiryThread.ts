import "server-only";
import type { createAdminClient } from "@/lib/supabase/admin";
import type { InquiryComment } from "@/lib/inquiry";

type Admin = ReturnType<typeof createAdminClient>;

/** 문의 댓글 (오래된 순). 0011 마이그레이션 전이면 빈 목록 */
export async function loadComments(admin: Admin, inquiryId: string, viewerId: string | null): Promise<InquiryComment[]> {
  const { data, error } = await admin
    .from("inquiry_comments")
    .select("id, user_id, is_admin, body, created_at")
    .eq("inquiry_id", inquiryId)
    .order("created_at", { ascending: true })
    .limit(200);
  if (error) return [];
  return (data ?? []).map((c) => ({
    id: c.id as string,
    isAdmin: !!c.is_admin,
    mine: !c.is_admin && viewerId !== null && c.user_id === viewerId,
    body: c.body as string,
    createdAt: c.created_at as string,
  }));
}

/** 작성자에게 보낼 메일 주소: 문의에 적은 메일 → 없으면 Google 로그인 메일 (게스트는 없음) */
export async function authorEmail(admin: Admin, inquiry: { email: string | null; user_id: string }) {
  if (inquiry.email) return inquiry.email;
  const { data } = await admin.auth.admin.getUserById(inquiry.user_id);
  return data.user && !data.user.is_anonymous ? data.user.email ?? null : null;
}
