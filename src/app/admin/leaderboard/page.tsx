import type { Metadata } from "next";
import { adminMetadata, requireAdminPage } from "@/lib/server/admin";
import { AdminShell } from "@/components/admin/AdminShell";
import { LeaderboardManager } from "@/components/admin/LeaderboardManager";

export function generateMetadata(): Promise<Metadata> {
  return adminMetadata("리더보드 관리");
}

export default async function AdminLeaderboardPage({ searchParams }: { searchParams: Promise<{ hidden?: string }> }) {
  const [admin, { hidden }] = await Promise.all([requireAdminPage(), searchParams]);
  return (
    <AdminShell active="/admin/leaderboard" email={admin.email}>
      <LeaderboardManager initialHidden={hidden === "only" || hidden === "none" ? hidden : "all"} />
    </AdminShell>
  );
}
