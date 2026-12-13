import type { Inquiry, InquiryCategory } from "@/lib/inquiry";
import { request } from "./http";

export function fetchMyInquiries() {
  return request<{ inquiries: Inquiry[] }>("/api/inquiries", { cache: "no-store" }).then((r) => r.inquiries);
}

export function sendInquiry(payload: { category: InquiryCategory; message: string; email?: string }) {
  return request<{ inquiry: Inquiry }>("/api/inquiries", { method: "POST", json: payload }).then((r) => r.inquiry);
}
