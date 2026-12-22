"use client";

import { useEffect, useState } from "react";

/** 관리자면 true. 확인 전·실패 시 false (버튼 표시용일 뿐, 실제 권한은 서버가 검사한다) */
export function useIsAdmin(deps: unknown[] = []) {
  const [admin, setAdmin] = useState(false);
  useEffect(() => {
    let alive = true;
    fetch("/api/admin/me", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((b) => alive && setAdmin(!!b?.admin))
      .catch(() => {});
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return admin;
}
