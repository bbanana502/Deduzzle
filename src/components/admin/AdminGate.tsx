"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { clearAdminTab, isAdminTab } from "@/lib/adminTab";

/**
 * 관리자 화면 입구: 이 탭에서 비밀번호를 친 적이 없으면 남아 있던 관리자 로그인을 끊고 로그인 화면으로 보낸다.
 * 확인이 끝나기 전에는 관리자 화면을 그리지 않는다 (잠깐 보였다 사라지는 일 방지).
 */
export function AdminGate({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const onLogin = pathname === "/admin/login";
  const [ok, setOk] = useState(false);

  useEffect(() => {
    if (onLogin || isAdminTab()) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setOk(true);
      return;
    }
    let alive = true;
    clearAdminTab();
    fetch("/api/admin/session", { method: "DELETE" })
      .catch(() => {})
      .finally(() => {
        if (!alive) return;
        router.replace("/admin/login");
        router.refresh();
      });
    return () => {
      alive = false;
    };
  }, [onLogin, router]);

  if (!ok && !onLogin) return <div className="min-h-dvh" aria-busy="true" />;
  return <>{children}</>;
}
