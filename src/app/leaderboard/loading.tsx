import { PageShell } from "@/components/PageShell";
import { LeaderboardSkeleton } from "@/components/feedback/skeletons";

export default function Loading() {
  return (
    <PageShell title="리더보드">
      <LeaderboardSkeleton />
    </PageShell>
  );
}
