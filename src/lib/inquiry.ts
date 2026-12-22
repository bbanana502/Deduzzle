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

/** DB의 문의 한 줄 (서버 안에서만 쓴다: user_id·email은 게시판으로 내보내지 않는다) */
export type InquiryRow = {
  id: string;
  user_id: string;
  nickname: string | null;
  category: InquiryCategory;
  message: string;
  status: InquiryStatus;
  reply: string | null;
  replied_at: string | null;
  is_private: boolean;
  created_at: string;
  /** 함께 보낸 게임 기록 (0007 마이그레이션 전이면 없음) */
  game_id?: string | null;
  /** 사진 경로 (Storage) */
  attachments?: string[];
};

/**
 * 문의 게시판에 보이는 글.
 * 남의 비밀글은 서버에서 닉네임·내용·답변을 비워서 보낸다 (message === null 이면 "비밀글").
 */
export type BoardInquiry = {
  id: string;
  category: InquiryCategory;
  status: InquiryStatus;
  is_private: boolean;
  mine: boolean;
  nickname: string | null;
  message: string | null;
  reply: string | null;
  replied_at: string | null;
  created_at: string;
  /** 함께 보낸 게임 기록 링크용 id (내용을 볼 수 있을 때만) */
  game_id: string | null;
  /** 붙인 사진 수 (사진은 관리자만 본다) */
  attachment_count: number;
};

export const INQUIRY_BOARD_PAGE_SIZE = 20;

/** 보는 사람(viewerId)에 따라 게시판에 내보낼 모양으로 바꾼다. 비밀글은 작성자 본인에게만 내용이 보인다 */
export function toBoardInquiry(row: InquiryRow, viewerId: string | null): BoardInquiry {
  const mine = viewerId !== null && row.user_id === viewerId;
  const visible = !row.is_private || mine;
  return {
    id: row.id,
    category: row.category,
    status: row.status,
    is_private: row.is_private,
    mine,
    nickname: visible ? row.nickname : null,
    message: visible ? row.message : null,
    reply: visible ? row.reply : null,
    replied_at: row.replied_at,
    created_at: row.created_at,
    game_id: visible ? row.game_id ?? null : null,
    attachment_count: row.attachments?.length ?? 0,
  };
}

/** 관리자 화면에서는 보낸 사람 정보까지 전부 */
export type AdminInquiry = Omit<InquiryRow, "user_id" | "attachments"> & {
  email: string | null;
  updated_at: string;
  /** 사진: 잠깐(1시간) 유효한 서명 주소 */
  attachment_urls: string[];
};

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
