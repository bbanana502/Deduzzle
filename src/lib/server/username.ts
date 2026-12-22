import "server-only";
import type { createAdminClient } from "@/lib/supabase/admin";
import { usernameKey } from "@/lib/account";

/**
 * 이 이름(대소문자·띄어쓰기 무시)을 다른 사람이 쓰고 있는지.
 * 0010 마이그레이션(username_key) 전이면 이름 목록을 읽어 같은 규칙으로 비교한다.
 */
export async function isUsernameTaken(admin: ReturnType<typeof createAdminClient>, name: string, exceptUserId: string | null) {
  const key = usernameKey(name);
  let q = admin.from("profiles").select("id").eq("username_key", key).limit(1);
  if (exceptUserId) q = q.neq("id", exceptUserId);
  const { data, error } = await q;
  if (!error) return (data ?? []).length > 0;
  if (error.code !== "42703") throw error;
  const { data: all } = await admin.from("profiles").select("id, username").not("username", "is", null).limit(10000);
  return (all ?? []).some((p) => p.id !== exceptUserId && usernameKey(p.username as string) === key);
}
