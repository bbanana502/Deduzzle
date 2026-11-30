import "server-only";
import { createClient as createSupabaseClient, type SupabaseClient } from "@supabase/supabase-js";
import { serviceRoleKey, supabasePublicConfig } from "@/lib/env";

let adminClient: SupabaseClient | null = null;

/**
 * service_role 키를 쓰는 서버 전용 클라이언트. RLS를 우회하므로 절대 클라이언트 번들에
 * 포함되면 안 되고, API Route(서버 코드)에서만 import해야 한다.
 * 세션 상태가 없으므로 요청마다 새로 만들지 않고 인스턴스 하나를 재사용한다.
 */
export function createAdminClient() {
  if (!adminClient) {
    adminClient = createSupabaseClient(supabasePublicConfig().url, serviceRoleKey(), {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }
  return adminClient;
}
