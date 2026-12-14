import type { BoardInquiry, InquiryCategory } from "@/lib/inquiry";
import { request } from "./http";

export type InquiryBoardPage = { inquiries: BoardInquiry[]; nextCursor: string | null };

/** 문의 게시판 한 쪽. mine이면 내 글만, before는 앞 쪽의 nextCursor */
export function fetchInquiryBoard({ mine = false, before }: { mine?: boolean; before?: string | null } = {}) {
  const q = new URLSearchParams();
  if (mine) q.set("mine", "1");
  if (before) q.set("before", before);
  const qs = q.toString();
  return request<InquiryBoardPage>(`/api/inquiries${qs ? `?${qs}` : ""}`, { cache: "no-store" });
}

export function sendInquiry(payload: { category: InquiryCategory; message: string; email?: string; isPrivate: boolean }) {
  return request<{ inquiry: BoardInquiry }>("/api/inquiries", { method: "POST", json: payload }).then((r) => r.inquiry);
}
