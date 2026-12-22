"use client";

import { useRouter } from "next/navigation";
import { clearAdminTab } from "@/lib/adminTab";

/** 비밀번호 로그인 세션 끝내기 */
export function AdminLogout() {
  const router = useRouter();
  return (
    <button
      type="button"
      onClick={async () => {
        clearAdminTab();
        await fetch("/api/admin/login", { method: "DELETE" }).catch(() => null);
        router.replace("/admin/login");
        router.refresh();
      }}
      className="rounded-full px-3 py-1.5 text-sm font-semibold text-ink-500 ring-1 ring-ink-200 hover:bg-ink-50 dark:ring-ink-700 dark:hover:bg-ink-800"
    >
      관리자 로그아웃
    </button>
  );
}
