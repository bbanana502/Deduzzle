/** 문의: 클라이언트 폼과 서버 검증이 같은 규칙을 쓴다 */
export const INQUIRY_CATEGORIES = [
  { value: "bug", label: "오류 신고" },
  { value: "puzzle", label: "퍼즐 · 힌트" },
  { value: "account", label: "계정 · 기록" },
  { value: "suggestion", label: "제안" },
  { value: "other", label: "기타" },
] as const;
export type InquiryCategory = (typeof INQUIRY_CATEGORIES)[number]["value"];
export const INQUIRY_CATEGORY_LABEL = Object.fromEntries(INQUIRY_CATEGORIES.map((c) => [c.value, c.label])) as Record<InquiryCategory, string>;

export type InquiryStatus = "open" | "answered" | "closed";
export const INQUIRY_STATUS_LABEL: Record<InquiryStatus, string> = { open: "답변 대기", answered: "답변 완료", closed: "닫힘" };

export const INQUIRY_MAX_LENGTH = 2000;
export const INQUIRY_REPLY_MAX_LENGTH = 2000;

export type Inquiry = {
  id: string;
  category: InquiryCategory;
  message: string;
  status: InquiryStatus;
  reply: string | null;
  replied_at: string | null;
  created_at: string;
};

/** 관리자 화면에서는 보낸 사람 정보까지 */
export type AdminInquiry = Inquiry & { nickname: string | null; email: string | null; updated_at: string };

export function isInquiryCategory(v: unknown): v is InquiryCategory {
  return INQUIRY_CATEGORIES.some((c) => c.value === v);
}

/** 문의 입력 검사. 문제가 없으면 null */
export function validateInquiry(input: { message: string; email: string }): string | null {
  const message = input.message.trim();
  if (message.length < 5) return "내용을 5자 이상 적어 주세요.";
  if (message.length > INQUIRY_MAX_LENGTH) return `내용은 ${INQUIRY_MAX_LENGTH}자까지 적을 수 있어요.`;
  const email = input.email.trim();
  if (email && (email.length > 200 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))) return "답장 받을 이메일 형식을 확인해 주세요.";
  return null;
}
