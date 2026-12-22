import { SiteHeader } from "./SiteHeader";

/** 리더보드·프로필·게시판 같은 보조 페이지의 공통 틀: 상단바(로고 · 주요 메뉴 · 내 계정) + 제목 */
export function PageShell({ title, children }: { title?: string; children: React.ReactNode }) {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 py-6 sm:py-10">
      <SiteHeader />
      {title && (
        <h1 className="fade-up text-3xl font-bold text-ink-900 dark:text-ink-50" style={{ "--d": "40ms" } as React.CSSProperties}>
          {title}
        </h1>
      )}
      {children}
    </main>
  );
}
