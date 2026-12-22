import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { AdminLoginForm } from "@/components/admin/AdminLoginForm";
import { adminPasswordEnabled, adminPasswordHint, getGoogleUser, isAdminEmail } from "@/lib/server/adminPassword";
import { HintEgg } from "@/components/admin/HintEgg";
import { Logo } from "@/components/Logo";
import { getAdmin } from "@/lib/server/admin";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "관리자 로그인 · Deduzzle", robots: { index: false, follow: false } };

export default async function AdminLoginPage() {
  if (!adminPasswordEnabled()) notFound();
  if (await getAdmin()) redirect("/admin");
  const google = await getGoogleUser();
  return (
    // 게임 화면과 분리된 관리 전용 화면: 플레이 링크 없이 로고만
    <main className="mx-auto flex min-h-screen w-full max-w-3xl flex-col items-center justify-center gap-8 px-4 py-10">
      <div className="inline-flex items-center gap-3 text-2xl font-bold tracking-tight text-ink-900 dark:text-white">
        <Logo size={36} className="rounded-xl" />
        Deduzzle
        <span className="rounded-full bg-clay-100 px-2.5 py-0.5 text-xs font-bold text-clay-700 dark:bg-clay-950 dark:text-clay-300">관리자</span>
      </div>
      <AdminLoginForm googleEmail={google?.email ?? null} isAdminAccount={!!google && isAdminEmail(google.email)} />
      {/* 힌트는 페이지 소스에 넣지 않는다: 구석 점을 세 번 눌러야 서버에서 받아온다 */}
      {adminPasswordHint() && <HintEgg />}
    </main>
  );
}
