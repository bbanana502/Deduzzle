import type { Metadata } from "next";
import { adminMetadata, requireAdminPage } from "@/lib/server/admin";
import { AdminShell } from "@/components/admin/AdminShell";
import { AdminOverview } from "@/components/admin/AdminOverview";

export function generateMetadata(): Promise<Metadata> {
  return adminMetadata("관리자");
}

export default async function AdminPage() {
  // 서버에서 토큰으로 권한 확인. 관리자가 아니면 404
  const admin = await requireAdminPage();
  return (
    <AdminShell active="/admin" email={admin.email}>
      <AdminOverview />
    </AdminShell>
  );
}
