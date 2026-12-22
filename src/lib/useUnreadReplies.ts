"use client";

import { useEffect, useState } from "react";

const KEY = "deduzzle:replies-seen";
const EVENT = "deduzzle:replies-seen";
/** 이 기기에서 문의를 쓴 적이 있는지: 없으면 서버에 확인하지 않는다 (방문자마다 2분마다 요청하지 않게) */
const ASKED = "deduzzle:has-inquiry";

export function rememberAsked() {
  try {
    localStorage.setItem(ASKED, "1");
  } catch {}
  window.dispatchEvent(new Event(EVENT));
}

function hasAsked() {
  try {
    return localStorage.getItem(ASKED) === "1";
  } catch {
    return false;
  }
}

function seenAt() {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

/** 내 문의를 봤다고 표시: 그 뒤에 달린 답변만 알림으로 센다 */
export function markRepliesSeen() {
  try {
    localStorage.setItem(KEY, new Date().toISOString());
  } catch {}
  window.dispatchEvent(new Event(EVENT));
}

/**
 * 내 문의에 새로 달린 답변 수. 처음 쓰는 기기면 지금부터 센다 (예전 답변으로 알림이 쏟아지지 않게).
 * 이 기기에서 문의를 쓴 적이 없으면 아예 확인하지 않는다.
 * 창으로 돌아올 때와 2분마다 다시 확인한다.
 */
export function useUnreadReplies() {
  const [count, setCount] = useState(0);
  useEffect(() => {
    let alive = true;
    const check = () => {
      if (!hasAsked()) return;
      let since = seenAt();
      if (!since) {
        markRepliesSeen();
        since = seenAt();
      }
      fetch(`/api/inquiries/unread?since=${encodeURIComponent(since ?? "")}`, { cache: "no-store" })
        .then((r) => (r.ok ? r.json() : null))
        .then((b) => alive && setCount(b?.count ?? 0))
        .catch(() => {});
    };
    check();
    const id = setInterval(check, 120_000);
    window.addEventListener("focus", check);
    window.addEventListener(EVENT, check);
    return () => {
      alive = false;
      clearInterval(id);
      window.removeEventListener("focus", check);
      window.removeEventListener(EVENT, check);
    };
  }, []);
  return count;
}
