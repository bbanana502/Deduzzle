import type { Metadata } from "next";
import { PageShell } from "@/components/PageShell";
import { ContactView } from "@/components/contact/ContactView";

export const metadata: Metadata = { title: "문의 게시판 · Deduzzle", description: "다른 사람들의 문의와 답변을 보고, 새 문의를 남길 수 있어요." };

export default function ContactPage() {
  return (
    <PageShell title="문의 게시판">
      <ContactView />
    </PageShell>
  );
}
