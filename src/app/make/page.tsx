import type { Metadata } from "next";
import { PageShell } from "@/components/PageShell";
import { MakePuzzle } from "@/components/make/MakePuzzle";
import { RequireLogin } from "@/components/auth/RequireLogin";

export const metadata: Metadata = {
  title: "문제 만들기 · Deduzzle",
  description: "비밀 숫자를 정하면 추리로만 풀리는 힌트를 만들어 드려요. 링크로 친구에게 문제를 내 보세요.",
};

export default function MakePage() {
  return (
    <PageShell title="문제 만들기">
      <RequireLogin what="문제를 만들">
        <MakePuzzle />
      </RequireLogin>
    </PageShell>
  );
}
