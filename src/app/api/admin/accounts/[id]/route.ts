import { createAdminClient } from "@/lib/supabase/admin";
import { requireAdminApi } from "@/lib/server/admin";
import { jsonError, jsonNoStore } from "@/lib/server/http";
import { removeAccount } from "@/lib/server/accounts";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** 계정 하나 완전 삭제 (게임·문의 기록 포함). 지금 관리자로 로그인해 있는 계정만 지울 수 없다 (메일이 같은 계정은 지워도 Google로 다시 로그인하면 새로 생긴다) */
export async function DELETE(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { admin: me, denied } = await requireAdminApi();
  if (denied) return denied;
  const { id } = await params;
  if (!UUID.test(id)) return jsonError("잘못된 계정이에요.", 400);
  if (id === me.userId) return jsonError("지금 로그인한 관리자 계정은 지울 수 없어요.", 400);

  const admin = createAdminClient();
  const { data } = await admin.auth.admin.getUserById(id);
  if (!data.user) return jsonError("없는 계정이에요.", 404);
  const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  if (!data.user.is_anonymous && adminEmail && data.user.email?.toLowerCase() === adminEmail) return jsonError("관리자 계정은 고정이라 지울 수 없어요.", 400);
  if (!(await removeAccount(admin, id))) return jsonError("계정을 지우지 못했어요.", 500);
  return jsonNoStore({ removed: true });
}
