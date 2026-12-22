"use client";

import { useEffect } from "react";

let mounted = 0;

/**
 * 관리자 화면(/admin/*) 전체를 감싼다.
 * - 열려 있는 동안 30초마다 "아직 열려 있음" 신호 → 탭·브라우저를 닫으면 신호가 끊겨 90초 안에 로그아웃
 * - 관리자 화면을 떠나 사이트의 다른 페이지로 가면 바로 로그아웃
 * (관리자 화면 안에서 탭을 옮기거나 새로고침하는 것은 떠난 것이 아니다)
 */
export function AdminPresence() {
  useEffect(() => {
    mounted++;
    const beat = () => fetch("/api/admin/session", { cache: "no-store" }).catch(() => {});
    const id = setInterval(beat, 30_000);
    return () => {
      clearInterval(id);
      mounted--;
      // 개발 모드에서 두 번 그려지는 경우를 피하려고 잠깐 기다렸다가, 정말 떠났을 때만 로그아웃
      setTimeout(() => {
        if (mounted === 0 && !location.pathname.startsWith("/admin")) {
          fetch("/api/admin/session", { method: "DELETE", keepalive: true }).catch(() => {});
        }
      }, 300);
    };
  }, []);
  return null;
}
