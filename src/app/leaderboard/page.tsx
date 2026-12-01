import type { Metadata } from "next";
import { PageShell } from "@/components/PageShell";
import { LeaderboardView } from "@/components/LeaderboardView";

export const metadata: Metadata = {
  title: "리더보드 · Deduzzle",
  description: "Deduzzle 랭킹을 점수, 시도 횟수, 걸린 시간별로 볼 수 있어요.",
};

export default function LeaderboardPage() {
  return (
    <PageShell title="리더보드">
      <LeaderboardView />
    </PageShell>
  );
}
