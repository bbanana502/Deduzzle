import Link from "next/link";
import { KIND_META, NUMBER_META } from "@/lib/variants/meta";
import { VARIANT_KINDS, type VariantKind } from "@/lib/variants/common";
import { Icon, type IconName } from "../icons/Icon";

const KINDS: { key: VariantKind | "number"; href: string; title: string; short: string; icon: IconName }[] = [
  { key: "number", href: "/play", title: NUMBER_META.title, short: NUMBER_META.short, icon: "game" },
  ...VARIANT_KINDS.map((k) => ({ key: k, href: `/play/${k}`, title: KIND_META[k].title, short: KIND_META[k].short, icon: KIND_META[k].icon as IconName })),
];

/** 퍼즐 종류 고르기: 숫자 추리(기본) · 기호 연산 · 색 순서 · 논리 표 · 한글 단어 */
export function KindPicker({ active, className = "" }: { active: VariantKind | "number"; className?: string }) {
  return (
    <nav aria-label="퍼즐 종류" className={`fade-up -mx-4 flex snap-x gap-2.5 overflow-x-auto px-4 pb-1 sm:mx-0 sm:grid sm:grid-cols-5 sm:overflow-visible sm:px-0 ${className}`}>
      {KINDS.map((k, i) => {
        const on = k.key === active;
        return (
          <Link
            key={k.key}
            href={k.href}
            aria-current={on ? "page" : undefined}
            className={`group flex w-40 shrink-0 snap-start flex-col gap-2 rounded-2xl p-3.5 text-left ring-2 transition duration-200 sm:w-auto ${on ? "bg-sage-600 text-white ring-sage-600 shadow-md" : "bg-paper text-ink-800 ring-ink-200 hover:-translate-y-0.5 hover:shadow-md dark:bg-ink-900 dark:text-ink-100 dark:ring-ink-700"}`}
            style={{ "--d": `${i * 40}ms` } as React.CSSProperties}
          >
            <span className={`flex h-9 w-9 items-center justify-center rounded-xl transition duration-200 group-hover:scale-110 ${on ? "bg-white/15" : "bg-sage-50 text-sage-700 dark:bg-sage-950 dark:text-sage-300"}`}>
              <Icon name={k.icon} className="h-5 w-5" />
            </span>
            <span className="text-[15px] font-bold">{k.title}</span>
            <span className={`text-xs leading-snug ${on ? "text-white/80" : "text-ink-500"}`}>{k.short}</span>
          </Link>
        );
      })}
    </nav>
  );
}
