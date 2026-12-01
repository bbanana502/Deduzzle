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
    const done = () => {
      document.documentElement.dataset.splash = "seen";
    };
    const id = setTimeout(done, 2400);
    // 스플래시가 끝나기 전에 다른 화면으로 넘어가도 "봤음"으로 처리 (돌아왔을 때 다시 뜨지 않게)
    return () => {
      clearTimeout(id);
      done();
    };
  }, []);
  return null;
}
