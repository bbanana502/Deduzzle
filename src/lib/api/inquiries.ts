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

export function sendInquiry(payload: {
  category: InquiryCategory;
  message: string;
  email?: string;
  isPrivate: boolean;
  gameId?: string;
  attachments?: string[];
}) {
  return request<{ inquiry: BoardInquiry }>("/api/inquiries", { method: "POST", json: payload }).then((r) => r.inquiry);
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
