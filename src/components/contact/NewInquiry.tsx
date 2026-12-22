"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { rememberAsked } from "@/lib/useUnreadReplies";
import { ContactForm } from "./ContactForm";
import { Icon } from "../icons/Icon";

/** 문의 쓰기 화면: 올리면 그 문의 상세로 이동 (답변·댓글을 그곳에서 이어서 본다) */
export function NewInquiry() {
  const router = useRouter();
  return (
    <div className="flex flex-col gap-4">
      <Link href="/contact" className="fade-up inline-flex w-fit items-center gap-1 text-sm font-semibold text-ink-500 transition hover:-translate-x-0.5 hover:text-ink-800 dark:hover:text-ink-200">
        <Icon name="arrowRight" className="h-4 w-4 rotate-180" />
        문의 게시판
      </Link>
      <div className="fade-up" style={{ "--d": "60ms" } as React.CSSProperties}>
        <ContactForm
          onSent={(it) => {
            rememberAsked();
            router.push(`/contact/${it.id}`);
          }}
        />
      </div>
    </div>
  );
}
