import { describe, expect, it } from "vitest";
import { INQUIRY_MAX_LENGTH, isInquiryCategory, validateInquiry } from "./inquiry";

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
