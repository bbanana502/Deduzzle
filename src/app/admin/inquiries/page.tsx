import type { Metadata } from "next";
import { adminMetadata, requireAdminPage } from "@/lib/server/admin";
import { AdminShell } from "@/components/admin/AdminShell";
import { InquiryManager } from "@/components/admin/InquiryManager";

export function generateMetadata(): Promise<Metadata> {
  return adminMetadata("문의 관리");
}

export default async function AdminInquiriesPage() {
  const admin = await requireAdminPage();
  return (
    <AdminShell active="/admin/inquiries" email={admin.email}>
      <InquiryManager />
    </AdminShell>
  );
}
