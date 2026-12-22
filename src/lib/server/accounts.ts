import "server-only";
import type { createAdminClient } from "@/lib/supabase/admin";
import { ATTACHMENT_BUCKET } from "@/lib/attachments";

/** 계정 완전 삭제: 문의 사진 파일 → 로그인 계정 (프로필·게임·시도·문의는 DB에서 함께 지워진다) */
export async function removeAccount(admin: ReturnType<typeof createAdminClient>, userId: string) {
  const { data: files } = await admin.storage.from(ATTACHMENT_BUCKET).list(userId, { limit: 1000 });
  if (files?.length) await admin.storage.from(ATTACHMENT_BUCKET).remove(files.map((f) => `${userId}/${f.name}`));
  const { error } = await admin.auth.admin.deleteUser(userId);
  return !error;
}
