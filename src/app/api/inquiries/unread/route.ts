import type { NextRequest } from "next/server";
import { getAuthInfo } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { jsonNoStore } from "@/lib/server/http";

/** 내 문의 중 since 이후에 관리자가 답변·댓글을 단 수 (화면의 알림 숫자). 로그인 안 했으면 0 */
export async function GET(request: NextRequest) {
  const auth = await getAuthInfo();
  if (!auth) return jsonNoStore({ count: 0 });
  const raw = request.nextUrl.searchParams.get("since");
  const since = raw && !Number.isNaN(Date.parse(raw)) ? new Date(raw).toISOString() : new Date(0).toISOString();
  // 관리자가 답변하거나 댓글을 단 시각(last_admin_at) 기준. 0011 마이그레이션 전이면 답변 시각
  const count = (col: string) =>
    createAdminClient().from("inquiries").select("id", { count: "exact", head: true }).eq("user_id", auth.userId).not(col, "is", null).gt(col, since);
  let r = await count("last_admin_at");
  if (r.error) r = await count("replied_at");
  return jsonNoStore({ count: r.count ?? 0 });
}
