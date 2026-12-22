import type { NextRequest } from "next/server";
import { getAuthInfo } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { jsonNoStore } from "@/lib/server/http";

/** 내 문의 중 since 이후에 답변이 달린 수 (화면의 알림 숫자). 로그인 안 했으면 0 */
export async function GET(request: NextRequest) {
  const auth = await getAuthInfo();
  if (!auth) return jsonNoStore({ count: 0 });
  const raw = request.nextUrl.searchParams.get("since");
  const since = raw && !Number.isNaN(Date.parse(raw)) ? new Date(raw).toISOString() : new Date(0).toISOString();
  const { count } = await createAdminClient()
    .from("inquiries")
    .select("id", { count: "exact", head: true })
    .eq("user_id", auth.userId)
    .not("replied_at", "is", null)
    .gt("replied_at", since);
  return jsonNoStore({ count: count ?? 0 });
}
