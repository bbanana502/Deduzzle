"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon, type IconName } from "../icons/Icon";

const TABS: { href: string; label: string; icon: IconName }[] = [
  { href: "/contact", label: "문의 게시판", icon: "chat" },
  { href: "/contact/new", label: "문의하기", icon: "edit" },
];

/** 문의 화면 위 두 칸 탭: [문의 게시판 | 문의하기]. 고른 칸 밑으로 배경이 미끄러진다 */
export function ContactTabs() {
  const pathname = usePathname();
  const idx = pathname === "/contact/new" ? 1 : 0;
  return (
    <nav aria-label="문의" className="fade-up relative grid grid-cols-2 rounded-2xl bg-ink-100 p-1 dark:bg-ink-800">
      <span
        aria-hidden
        className="absolute inset-y-1 left-1 w-[calc(50%-0.25rem)] rounded-xl bg-paper shadow-sm transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] dark:bg-ink-900"
        style={{ transform: `translateX(${idx * 100}%)` }}
      />
      {TABS.map((t, i) => (
        <Link
          key={t.href}
          href={t.href}
          aria-current={i === idx ? "page" : undefined}
          className={`relative z-10 flex h-11 items-center justify-center gap-2 rounded-xl text-sm font-bold transition-colors ${i === idx ? "text-ink-900 dark:text-ink-50" : "text-ink-500 hover:text-ink-800 dark:text-ink-400 dark:hover:text-ink-100"}`}
        >
          <Icon name={t.icon} className="h-4 w-4" />
          {t.label}
        </Link>
      ))}
    </nav>
  );
}
