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

/** 답변 대기 → (관리자 답변·댓글) → 답변 완료. 작성자가 댓글을 달면 다시 답변 대기 */
export type InquiryStatus = "open" | "answered";
export const INQUIRY_STATUS_LABEL: Record<InquiryStatus, string> = { open: "답변 대기", answered: "답변 완료" };
export const INQUIRY_COMMENT_MAX_LENGTH = 1000;

/** 문의 아래 댓글 (작성자 · 관리자) */
export type InquiryComment = {
  id: string;
  isAdmin: boolean;
  /** 이 댓글을 보는 사람이 쓴 것인지 */
  mine: boolean;
  body: string;
  createdAt: string;
};

export const INQUIRY_MAX_LENGTH = 2000;
export const INQUIRY_TITLE_MAX_LENGTH = 60;
export const INQUIRY_REPLY_MAX_LENGTH = 2000;

/** DB의 문의 한 줄 (서버 안에서만 쓴다: user_id·email은 게시판으로 내보내지 않는다) */
export type InquiryRow = {
  id: string;
  user_id: string;
  nickname: string | null;
  category: InquiryCategory;
  /** 제목 (0008 마이그레이션 전·예전 글은 없음 → 본문 첫 줄로 대신) */
  title?: string | null;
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
  /** 제목 (남의 비밀글이면 null) */
  title: string | null;
  message: string | null;
  reply: string | null;
  replied_at: string | null;
  created_at: string;
  /** 함께 보낸 게임 기록 링크용 id (내용을 볼 수 있을 때만) */
  game_id: string | null;
};

export const INQUIRY_BOARD_PAGE_SIZE = 20;

/** 보는 사람(viewerId)에 따라 게시판에 내보낼 모양으로 바꾼다. 비밀글은 작성자 본인에게만 내용이 보인다 */
export function toBoardInquiry(row: InquiryRow, viewerId: string | null): BoardInquiry {
  const mine = viewerId !== null && row.user_id === viewerId;
  const visible = !row.is_private || mine;
  return {
    id: row.id,
    category: row.category,
    // 예전 "해결됨"(closed)은 답변 완료로 본다
    status: (row.status as string) === "open" ? "open" : "answered",
    is_private: row.is_private,
    mine,
    nickname: visible ? row.nickname : null,
    title: visible ? inquiryTitle(row) : null,
    message: visible ? row.message : null,
    reply: visible ? row.reply : null,
    replied_at: row.replied_at,
    created_at: row.created_at,
    game_id: visible ? row.game_id ?? null : null,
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

/** 제목: 있으면 그대로, 없으면(예전 글) 본문 첫 줄 앞부분 */
export function inquiryTitle(row: { title?: string | null; message: string }): string {
  const t = row.title?.trim();
  if (t) return t;
  const first = row.message.trim().split("\n")[0] ?? "";
  return first.length > 40 ? `${first.slice(0, 40)}…` : first;
}

/** 게시판 보기 조건 */
export type BoardVisibility = "all" | "public" | "private";
export type BoardSort = "new" | "old";

/** 검색어를 PostgREST 필터에 안전하게 넣을 수 있게 정리 (특수 문자는 빼고 공백 정리, 40자까지) */
export function cleanSearch(q: string | null | undefined): string {
  return (q ?? "").replace(/[%_*,()"'\\.:]/g, " ").replace(/\s+/g, " ").trim().slice(0, 40);
}

export type InquiryFieldErrors = Partial<Record<"title" | "message" | "email", string>>;

/** 문의 입력 검사: 칸마다 문제를 알려준다 (각 칸 밑에 보여줌). 문제가 없으면 빈 객체 */
export function inquiryFieldErrors(input: { title?: string; message: string; email: string }): InquiryFieldErrors {
  const errors: InquiryFieldErrors = {};
  if (input.title !== undefined) {
    const title = input.title.trim();
    if (title.length < 2) errors.title = "제목을 2자 이상 적어 주세요.";
    else if (title.length > INQUIRY_TITLE_MAX_LENGTH) errors.title = `제목은 ${INQUIRY_TITLE_MAX_LENGTH}자까지 적을 수 있어요.`;
  }
  const message = input.message.trim();
  if (message.length < 5) errors.message = "내용을 5자 이상 적어 주세요.";
  else if (message.length > INQUIRY_MAX_LENGTH) errors.message = `내용은 ${INQUIRY_MAX_LENGTH}자까지 적을 수 있어요.`;
  const email = input.email.trim();
  if (email && (email.length > 200 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))) errors.email = "답장 받을 이메일 형식을 확인해 주세요.";
  return errors;
}

/** 문의 입력 검사 (서버용: 첫 번째 문제 하나). 문제가 없으면 null */
export function validateInquiry(input: { title?: string; message: string; email: string }): string | null {
  const e = inquiryFieldErrors(input);
  return e.title ?? e.message ?? e.email ?? null;
}
