import type { Metadata } from "next";
import { adminMetadata, requireAdminPage } from "@/lib/server/admin";
import { AdminShell } from "@/components/admin/AdminShell";
import { AccountDetail } from "@/components/admin/AccountDetail";

export function generateMetadata(): Promise<Metadata> {
  return adminMetadata("계정 기록");
}

export default async function AdminAccountPage({ params }: { params: Promise<{ id: string }> }) {
  const [admin, { id }] = await Promise.all([requireAdminPage(), params]);
  return (
    <AdminShell active="/admin/accounts" email={admin.email}>
      <AccountDetail id={id} />
    </AdminShell>
  );
}
