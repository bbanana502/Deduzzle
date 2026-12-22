import type { Metadata } from "next";
import { PageShell } from "@/components/PageShell";
import { NewInquiry } from "@/components/contact/NewInquiry";

export const metadata: Metadata = { title: "문의하기 · Deduzzle", description: "오류 신고, 퍼즐·계정 문의, 제안을 보낼 수 있어요." };

export default function NewInquiryPage() {
  return (
    <PageShell title="문의하기">
      <NewInquiry />
    </PageShell>
  );
}
