import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { PageShell } from "@/components/PageShell";
import { AdminLoginForm } from "@/components/admin/AdminLoginForm";
import { adminPasswordEnabled, adminPasswordHint } from "@/lib/server/adminPassword";
import { HintEgg } from "@/components/admin/HintEgg";
import { getAdmin } from "@/lib/server/admin";

export const metadata: Metadata = { title: "관리자 로그인 · Deduzzle", robots: { index: false, follow: false } };

export default async function AdminLoginPage() {
  if (!adminPasswordEnabled()) notFound();
  if (await getAdmin()) redirect("/admin");
  return (
    <PageShell>
      <AdminLoginForm />
      {/* 힌트는 페이지 소스에 넣지 않는다: 구석 점을 세 번 눌러야 서버에서 받아온다 */}
      {adminPasswordHint() && <HintEgg />}
    </PageShell>
  );
}
