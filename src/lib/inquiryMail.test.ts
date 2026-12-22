import { describe, expect, it } from "vitest";
import { inquiryMail } from "./inquiryMail";

const base = { nickname: "bbanana", isPrivate: false, replyTo: null, adminUrl: "https://x/admin/inquiries" };

describe("inquiryMail", () => {
  it("제목에 눈에 띄는 표시와 분류, 내용 앞부분이 들어간다", () => {
    const m = inquiryMail({ ...base, category: "suggestion", message: "리더보드에 전체 탭이 있으면 좋겠어요" });
    expect(m.subject).toBe("[NEW] [Deduzzle 새 문의] 제안 — 리더보드에 전체 탭이 있으면 좋겠어요");
  });
  it("오류 신고는 [긴급], 비밀글 표시, 긴 내용은 줄임", () => {
    const m = inquiryMail({ ...base, category: "bug", isPrivate: true, message: "가".repeat(50) });
    expect(m.subject.startsWith("[긴급] [Deduzzle 새 문의] 오류 신고 · 비밀글 — ")).toBe(true);
    expect(m.subject.endsWith("…")).toBe(true);
  });
  it("HTML 본문은 내용을 이스케이프한다", () => {
    const m = inquiryMail({ ...base, category: "other", message: "<script>alert(1)</script>" });
    expect(m.html).not.toContain("<script>");
    expect(m.html).toContain("&lt;script&gt;");
  });
});
