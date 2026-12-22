import type { BoardInquiry, BoardSort, BoardVisibility, InquiryCategory, InquiryComment, InquiryStatus } from "@/lib/inquiry";
import { request } from "./http";

export type InquiryBoardPage = { inquiries: BoardInquiry[]; nextOffset: number | null };
export type BoardFilters = {
  mine?: boolean;
  q?: string;
  visibility?: BoardVisibility;
  category?: InquiryCategory | "all";
  status?: InquiryStatus | "all";
  sort?: BoardSort;
};

/** 문의 게시판 한 쪽 (검색·필터·정렬, offset은 앞 쪽의 nextOffset) */
export function fetchInquiryBoard(f: BoardFilters = {}, offset = 0) {
  const q = new URLSearchParams();
  if (f.mine) q.set("mine", "1");
  if (f.q?.trim()) q.set("q", f.q.trim());
  if (f.visibility && f.visibility !== "all") q.set("visibility", f.visibility);
  if (f.category && f.category !== "all") q.set("category", f.category);
  if (f.status && f.status !== "all") q.set("status", f.status);
  if (f.sort === "old") q.set("sort", "old");
  if (offset) q.set("offset", String(offset));
  const qs = q.toString();
  return request<InquiryBoardPage>(`/api/inquiries${qs ? `?${qs}` : ""}`, { cache: "no-store" });
}

export function sendInquiry(payload: {
  category: InquiryCategory;
  title: string;
  message: string;
  email?: string;
  isPrivate: boolean;
  gameId?: string;
  attachments?: string[];
}) {
  return request<{ inquiry: BoardInquiry }>("/api/inquiries", { method: "POST", json: payload }).then((r) => r.inquiry);
}

/** 내 문의 고치기 (답변이 달린 문의는 409) */
export function editInquiry(id: string, patch: { title: string; message: string; category?: InquiryCategory; isPrivate?: boolean }) {
  return request<{ inquiry: BoardInquiry }>(`/api/inquiries/${id}`, { method: "PATCH", json: patch }).then((r) => r.inquiry);
}

/** 문의 사진 한 장 올리기 → Storage 경로 */
export async function uploadInquiryPhoto(file: File) {
  const form = new FormData();
  form.append("file", file);
  const res = await fetch("/api/inquiries/attachments", { method: "POST", body: form });
  const body = await res.json().catch(() => null);
  if (!res.ok) throw new Error(body?.error ?? "사진을 올리지 못했어요.");
  return body.path as string;
}

export type MyGame = { id: string; digit_count: number; hint_level: "few" | "normal" | "many"; status: "playing" | "won" | "abandoned"; score: number | null; created_at: string };

/** 문의에 붙일 내 최근 게임 */
export function fetchMyGames() {
  return request<{ games: MyGame[] }>("/api/games/mine", { cache: "no-store" }).then((r) => r.games);
}

export type InquiryDetail = {
  inquiry: BoardInquiry;
  comments: InquiryComment[];
  canEdit: boolean;
  canComment: boolean;
  viewerIsAdmin: boolean;
};

/** 문의 하나 + 댓글 */
export function fetchInquiry(id: string) {
  return request<InquiryDetail>(`/api/inquiries/${id}`, { cache: "no-store" });
}

/** 댓글 달기 → 바뀐 댓글 목록 */
export function postComment(id: string, body: string) {
  return request<{ comments: InquiryComment[] }>(`/api/inquiries/${id}/comments`, { method: "POST", json: { body } }).then((r) => r.comments);
}
