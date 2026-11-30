"use client";

import { useEffect } from "react";

export const SPLASH_KEY = "deduzzle:splash-seen";

/** 스플래시를 이번 세션에 봤다고 기록하고, 애니메이션이 끝나면 DOM에서 치운다. */
export function SplashDismiss() {
  useEffect(() => {
    try {
      sessionStorage.setItem(SPLASH_KEY, "1");
    } catch {
      // 저장소를 못 쓰는 환경이면 다음에도 다시 보일 뿐이라 무시
    }
    const id = setTimeout(() => {
      document.documentElement.dataset.splash = "seen";
    }, 2400);
    return () => clearTimeout(id);
  }, []);
  return null;
}
