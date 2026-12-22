import Link from "next/link";
import { Logo } from "../Logo";
import { AdminLogout } from "./AdminLogout";
import { InquiryBadge } from "./InquiryAlert";

const TABS = [
  { href: "/admin", label: "요약" },
  { href: "/admin/leaderboard", label: "리더보드 관리" },
  { href: "/admin/inquiries", label: "문의" },
] as const;

/** 관리자 화면 공통 틀: 상단 탭 + 지금 로그인한 관리자. 게임과 분리된 관리 전용 화면이라 플레이로 가는 링크는 두지 않는다 */
export function AdminShell({ active, email, children }: { active: (typeof TABS)[number]["href"]; email: string | null; children: React.ReactNode }) {
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 py-8 sm:py-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link href="/admin" className="inline-flex items-center gap-3 text-2xl font-bold tracking-tight text-ink-900 dark:text-white">
          <Logo size={36} className="rounded-xl" />
          Deduzzle
          <span className="rounded-full bg-clay-100 px-2.5 py-0.5 text-xs font-bold text-clay-700 dark:bg-clay-950 dark:text-clay-300">관리자</span>
        </Link>
        <div className="flex items-center gap-3">
          {email && <span className="text-sm text-ink-500 dark:text-ink-400">{email}</span>}
          <AdminLogout />
        </div>
      </div>
      <nav className="flex gap-1 overflow-x-auto rounded-2xl bg-ink-100 p-1 dark:bg-ink-800">
        {TABS.map((t) => (
          <Link
            key={t.href}
            href={t.href}
            aria-current={active === t.href ? "page" : undefined}
            className={`inline-flex shrink-0 items-center rounded-xl px-4 py-2 text-sm font-semibold transition ${
              active === t.href ? "bg-paper text-ink-900 shadow-sm dark:bg-ink-900 dark:text-ink-50" : "text-ink-500 hover:text-ink-800 dark:text-ink-400 dark:hover:text-ink-100"
            }`}
          >
            {t.label}
            {t.href === "/admin/inquiries" && <InquiryBadge />}
          </Link>
        ))}
      </nav>
      {children}
    </main>
  );
}
