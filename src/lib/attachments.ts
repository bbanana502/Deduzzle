/** 문의 사진 첨부 규칙: 클라이언트와 서버가 같이 쓴다 */
export const ATTACHMENT_BUCKET = "inquiry-attachments";
export const MAX_ATTACHMENTS = 3;
export const MAX_ATTACHMENT_BYTES = 5 * 1024 * 1024;
export const ATTACHMENT_TYPES = ["image/png", "image/jpeg", "image/webp", "image/gif"] as const;

/** 파일 앞부분으로 실제 이미지 종류를 알아낸다 (확장자·브라우저가 알려준 종류는 믿지 않는다) */
export function sniffImage(head: Uint8Array): { type: (typeof ATTACHMENT_TYPES)[number]; ext: string } | null {
  const at = (i: number, bytes: number[]) => bytes.every((b, j) => head[i + j] === b);
  if (at(0, [0x89, 0x50, 0x4e, 0x47])) return { type: "image/png", ext: "png" };
  if (at(0, [0xff, 0xd8, 0xff])) return { type: "image/jpeg", ext: "jpg" };
  if (at(0, [0x47, 0x49, 0x46, 0x38])) return { type: "image/gif", ext: "gif" };
  if (at(0, [0x52, 0x49, 0x46, 0x46]) && at(8, [0x57, 0x45, 0x42, 0x50])) return { type: "image/webp", ext: "webp" };
  return null;
}

/** 서버에 올린 내 사진 경로인지 ("<user_id>/<uuid>.<ext>") */
export function isOwnAttachmentPath(path: unknown, userId: string): path is string {
  return typeof path === "string" && new RegExp(`^${userId}/[0-9a-f-]{36}\\.(png|jpg|gif|webp)$`).test(path);
}
