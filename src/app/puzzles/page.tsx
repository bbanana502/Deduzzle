import type { Metadata } from "next";
import { PageShell } from "@/components/PageShell";
import { PuzzleBoard } from "@/components/board/PuzzleBoard";
import { RequireLogin } from "@/components/auth/RequireLogin";

export const metadata: Metadata = {
  title: "문제 게시판 · Deduzzle",
  description: "다른 사람들이 낸 숫자 추리 문제를 풀어 보고, 내가 만든 문제도 올려 보세요.",
};

export default function PuzzlesPage() {
  return (
    <PageShell title="문제 게시판">
      <RequireLogin what="문제 게시판을 보">
        <PuzzleBoard />
      </RequireLogin>
    </PageShell>
  );
}
