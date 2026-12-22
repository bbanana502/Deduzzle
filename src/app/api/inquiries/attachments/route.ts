import { randomUUID } from "node:crypto";
import { getUserId } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { jsonError, jsonNoStore } from "@/lib/server/http";
import { ATTACHMENT_BUCKET, MAX_ATTACHMENT_BYTES, sniffImage } from "@/lib/attachments";

// 사진 올리기 남용 방지: 사용자마다 10분에 10장 (인스턴스별)
const WINDOW_MS = 10 * 60_000;
const MAX_UPLOADS = 10;
const uploads = new Map<string, number[]>();

/** 문의 사진 한 장 올리기 (multipart: file). 돌려준 path를 문의 보낼 때 attachments에 넣는다 */
export async function POST(request: Request) {
  const userId = await getUserId();
  if (!userId) return jsonError("로그인이 필요합니다.", 401);

  const now = Date.now();
  const recent = (uploads.get(userId) ?? []).filter((t) => now - t < WINDOW_MS);
  if (recent.length >= MAX_UPLOADS) return jsonError("사진을 너무 많이 올렸어요. 잠시 후 다시 해 주세요.", 429);

  const form = await request.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) return jsonError("사진 파일을 골라 주세요.", 400);
  if (file.size > MAX_ATTACHMENT_BYTES) return jsonError("사진은 한 장에 5MB까지 올릴 수 있어요.", 413);

  const bytes = new Uint8Array(await file.arrayBuffer());
  const kind = sniffImage(bytes.subarray(0, 16));
  if (!kind) return jsonError("PNG · JPG · WEBP · GIF 사진만 올릴 수 있어요.", 415);

  const path = `${userId}/${randomUUID()}.${kind.ext}`;
  const { error } = await createAdminClient().storage.from(ATTACHMENT_BUCKET).upload(path, bytes, { contentType: kind.type, upsert: false });
  if (error) return jsonError("사진을 올리지 못했어요.", 500);

  uploads.set(userId, [...recent, now]);
  return jsonNoStore({ path }, { status: 201 });
}
