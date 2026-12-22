import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { PageShell } from "@/components/PageShell";
import { AdminLoginForm } from "@/components/admin/AdminLoginForm";
import { adminPasswordEnabled, adminPasswordHint } from "@/lib/server/adminPassword";
import { getAdmin } from "@/lib/server/admin";

export const metadata: Metadata = { title: "관리자 로그인 · Deduzzle", robots: { index: false, follow: false } };

export default async function AdminLoginPage() {
  if (!adminPasswordEnabled()) notFound();
  if (await getAdmin()) redirect("/admin");
  return (
    <PageShell>
      <AdminLoginForm hint={adminPasswordHint()} />
    </PageShell>
  );
}
