"use client";

import { useEffect, useState } from "react";

export const FRIENDS_EVENT = "deduzzle:friends-changed";

/** 받은 친구 요청 수 (Google 계정일 때만 확인). 창으로 돌아올 때와 2분마다 다시 확인한다 */
export function useFriendRequests(enabled: boolean) {
  const [count, setCount] = useState(0);
  useEffect(() => {
    if (!enabled) return;
    let alive = true;
    const check = () =>
      fetch("/api/friends/pending", { cache: "no-store" })
        .then((r) => (r.ok ? r.json() : null))
        .then((b) => alive && setCount(b?.count ?? 0))
        .catch(() => {});
    check();
    const id = setInterval(check, 120_000);
    window.addEventListener("focus", check);
    window.addEventListener(FRIENDS_EVENT, check);
    return () => {
      alive = false;
      clearInterval(id);
      window.removeEventListener("focus", check);
      window.removeEventListener(FRIENDS_EVENT, check);
    };
  }, [enabled]);
  return enabled ? count : 0;
}
