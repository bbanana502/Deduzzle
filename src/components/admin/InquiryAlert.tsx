"use client";

import { Icon } from "@/components/icons/Icon";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { fetchAdminStats } from "@/lib/api";

const POLL_MS = 30_000;

/**
 * 관리자 화면 "문의" 탭의 알림 배지: 답변 대기 문의 수.
 * 관리자 화면을 열어 둔 동안 30초마다 확인해서, 새 문의가 오면 배지가 깜빡이고 오른쪽 위에 알림을 띄운다.
 * 탭 제목에도 (N)을 붙여서 다른 탭에 있어도 보이게.
 */
export function InquiryBadge() {
  const [open, setOpen] = useState<number | null>(null);
  const [fresh, setFresh] = useState(0);
  const last = useRef<number | null>(null);

  useEffect(() => {
    let alive = true;
    const check = () =>
      fetchAdminStats()
        .then((s) => {
          if (!alive) return;
          if (last.current !== null && s.openInquiries > last.current) setFresh((n) => n + (s.openInquiries - last.current!));
          last.current = s.openInquiries;
          setOpen(s.openInquiries);
        })
        .catch(() => {});
    check();
    const id = setInterval(check, POLL_MS);
    const onFocus = () => check();
    window.addEventListener("focus", onFocus);
    return () => {
      alive = false;
      clearInterval(id);
      window.removeEventListener("focus", onFocus);
    };
  }, []);

  // 브라우저 탭 제목에 답변 대기 수
  useEffect(() => {
    if (open === null) return;
    const base = document.title.replace(/^\(\d+\) /, "");
    document.title = open > 0 ? `(${open}) ${base}` : base;
  }, [open]);

  return (
    <>
      {!!open && (
        <span
          aria-label={`답변 대기 문의 ${open}건`}
          className={`ml-1.5 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-clay-500 px-1.5 text-[11px] font-bold text-white ${fresh ? "animate-pulse" : ""}`}
        >
          {open}
        </span>
      )}
      {fresh > 0 && (
        <div role="status" className="fixed right-4 top-4 z-50 flex items-center gap-3 rounded-2xl bg-ink-900 px-4 py-3 text-sm text-white shadow-xl dark:bg-ink-50 dark:text-ink-900">
          <Icon name="bell" className="h-4 w-4 text-mustard-300 dark:text-clay-600" />
          새 문의 {fresh}건이 왔어요
          <Link href="/admin/inquiries" onClick={() => setFresh(0)} className="font-bold text-mustard-300 hover:underline dark:text-clay-600">
            보기
          </Link>
          <button type="button" onClick={() => setFresh(0)} aria-label="알림 닫기" className="text-white/60 hover:text-white dark:text-ink-500">
            <Icon name="close" className="h-4 w-4" />
          </button>
        </div>
      )}
    </>
  );
}
