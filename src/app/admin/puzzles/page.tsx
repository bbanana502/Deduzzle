import type { Metadata } from "next";
import { adminMetadata, requireAdminPage } from "@/lib/server/admin";
import { AdminShell } from "@/components/admin/AdminShell";
import { PuzzleManager } from "@/components/admin/PuzzleManager";

export function generateMetadata(): Promise<Metadata> {
  return adminMetadata("문제 관리");
}

export default async function AdminPuzzlesPage() {
  const admin = await requireAdminPage();
  return (
    <AdminShell active="/admin/puzzles" email={admin.email}>
      <PuzzleManager />
    </AdminShell>
  );
}
