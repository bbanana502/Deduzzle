import { describe, expect, it } from "vitest";
import { isOwnAttachmentPath, sniffImage } from "./attachments";

describe("sniffImage", () => {
  it("파일 앞부분으로 이미지 종류를 알아낸다", () => {
    expect(sniffImage(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0, 0]))?.type).toBe("image/png");
    expect(sniffImage(new Uint8Array([0xff, 0xd8, 0xff, 0xe0]))?.ext).toBe("jpg");
    expect(sniffImage(new Uint8Array([0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50]))?.type).toBe("image/webp");
  });
  it("이미지가 아니면 null (확장자만 바꾼 파일 등)", () => {
    expect(sniffImage(new TextEncoder().encode("<svg onload=alert(1)>"))).toBeNull();
  });
});

describe("isOwnAttachmentPath", () => {
  const uid = "11111111-2222-3333-4444-555555555555";
  it("내 폴더의 올바른 파일만 허용", () => {
    expect(isOwnAttachmentPath(`${uid}/aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee.png`, uid)).toBe(true);
    expect(isOwnAttachmentPath(`other/aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee.png`, uid)).toBe(false);
    expect(isOwnAttachmentPath(`${uid}/../x.png`, uid)).toBe(false);
  });
});
