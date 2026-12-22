import Link from "next/link";
import { Logo } from "./Logo";

/** 리더보드·프로필 같은 보조 페이지의 공통 틀: 로고(처음 화면) + 플레이하러 가기 하나만 */
export function PageShell({ title, children }: { title?: string; children: React.ReactNode }) {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 py-8 sm:py-12">
      <div className="flex items-center justify-between gap-3">
        <Link href="/" className="inline-flex items-center gap-3 text-2xl font-bold tracking-tight text-ink-900 dark:text-white">
          <Logo size={36} className="rounded-xl" />
          Deduzzle
        </Link>
        <Link
          href="/play"
          className="rounded-full px-4 py-2 text-sm font-semibold text-sage-700 ring-1 ring-ink-200 transition hover:bg-ink-50 dark:text-sage-300 dark:ring-ink-700 dark:hover:bg-ink-800"
        >
          플레이하러 가기 ›
        </Link>
      </div>
      {title && <h1 className="text-3xl font-bold text-ink-900 dark:text-ink-50">{title}</h1>}
      {children}
    </main>
  );
}
