import type { Metadata } from "next";
import { PageShell } from "@/components/PageShell";
import { InquiryDetailView } from "@/components/contact/InquiryDetailView";

export const metadata: Metadata = { title: "문의 · Deduzzle", robots: { index: false } };

/** 문의 하나: 내용 · 관리자 답변 · 댓글 */
export default async function InquiryPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <PageShell>
      <InquiryDetailView id={id} />
    </PageShell>
  );
}
