import type { Metadata } from "next";
import { adminMetadata, requireAdminPage } from "@/lib/server/admin";
import { AdminShell } from "@/components/admin/AdminShell";
import { AccountManager } from "@/components/admin/AccountManager";

export function generateMetadata(): Promise<Metadata> {
  return adminMetadata("계정 관리");
}

export default async function AdminAccountsPage() {
  const admin = await requireAdminPage();
  return (
    <AdminShell active="/admin/accounts" email={admin.email}>
      <AccountManager />
    </AdminShell>
  );
}
