import { describe, expect, it } from "vitest";
import { INQUIRY_MAX_LENGTH, cleanSearch, inquiryTitle, isInquiryCategory, toBoardInquiry, validateInquiry, type InquiryRow } from "./inquiry";

describe("validateInquiry", () => {
  it("짧은 내용은 거절", () => {
    expect(validateInquiry({ message: "  안녕 ", email: "" })).not.toBeNull();
  });
  it("너무 긴 내용은 거절", () => {
    expect(validateInquiry({ message: "가".repeat(INQUIRY_MAX_LENGTH + 1), email: "" })).not.toBeNull();
  });
  it("이메일은 비워도 되지만 적으면 형식 확인", () => {
    expect(validateInquiry({ message: "퍼즐이 안 풀려요", email: "" })).toBeNull();
    expect(validateInquiry({ message: "퍼즐이 안 풀려요", email: "a@b.co" })).toBeNull();
    expect(validateInquiry({ message: "퍼즐이 안 풀려요", email: "not-email" })).not.toBeNull();
  });
});

describe("isInquiryCategory", () => {
  it("정해진 분류만 허용", () => {
    expect(isInquiryCategory("bug")).toBe(true);
    expect(isInquiryCategory("admin")).toBe(false);
  });
});

describe("toBoardInquiry", () => {
  const row: InquiryRow = {
    id: "q1",
    user_id: "author",
    nickname: "추리왕",
    category: "bug",
    message: "성적표가 안 떠요",
    status: "answered",
    reply: "고쳤어요",
    replied_at: "2026-12-14T00:00:00Z",
    is_private: true,
    created_at: "2026-12-13T00:00:00Z",
  };

  it("남의 비밀글은 닉네임·내용·답변을 지운다", () => {
    for (const viewer of [null, "someone-else"]) {
      const b = toBoardInquiry(row, viewer);
      expect(b).toMatchObject({ mine: false, is_private: true, nickname: null, message: null, reply: null });
    }
  });
  it("작성자 본인은 자기 비밀글을 본다", () => {
    expect(toBoardInquiry(row, "author")).toMatchObject({ mine: true, nickname: "추리왕", message: "성적표가 안 떠요", reply: "고쳤어요" });
  });
  it("공개글은 누구나 본다", () => {
    expect(toBoardInquiry({ ...row, is_private: false }, null)).toMatchObject({ mine: false, message: "성적표가 안 떠요", reply: "고쳤어요" });
  });
  it("작성자 id는 내보내지 않는다", () => {
    expect(Object.keys(toBoardInquiry(row, "author"))).not.toContain("user_id");
  });
});


describe("inquiryTitle", () => {
  it("제목이 있으면 제목, 없으면 본문 첫 줄", () => {
    expect(inquiryTitle({ title: "리더보드 오류", message: "본문" })).toBe("리더보드 오류");
    expect(inquiryTitle({ title: null, message: "첫 줄\n둘째 줄" })).toBe("첫 줄");
    expect(inquiryTitle({ message: "가".repeat(50) })).toBe(`${"가".repeat(40)}…`);
  });
});

describe("cleanSearch", () => {
  it("필터 문법을 깨는 문자를 뺀다", () => {
    expect(cleanSearch("a,b)or(is_private.eq.true")).toBe("a b or is private eq true");
    expect(cleanSearch("  100% 버그 ")).toBe("100 버그");
    expect(cleanSearch(null)).toBe("");
  });
});
