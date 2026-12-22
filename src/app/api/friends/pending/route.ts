import { getAuthInfo } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { jsonNoStore } from "@/lib/server/http";

/** 받은 친구 요청 수 (메뉴 배지) */
export async function GET() {
  const auth = await getAuthInfo();
  if (!auth || auth.isAnonymous) return jsonNoStore({ count: 0 });
  const { count } = await createAdminClient().from("friendships").select("user_id", { count: "exact", head: true }).eq("friend_id", auth.userId).eq("status", "pending");
  return jsonNoStore({ count: count ?? 0 });
}
