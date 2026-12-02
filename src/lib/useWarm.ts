"use client";

import { useEffect } from "react";

/**
 * 서버리스 함수 예열: 화면이 열릴 때와 보고 있는 동안 4분마다 가벼운 GET을 보내
 * 실제 요청(게임 시작·정답 제출)이 콜드 스타트로 느려지지 않게 한다.
 * url이 null이면 아무것도 하지 않는다.
 */
export function useWarm(url: string | null) {
  useEffect(() => {
    if (!url) return;
    const warm = () => {
      if (document.visibilityState === "visible") fetch(url, { cache: "no-store" }).catch(() => {});
    };
    warm();
    const timer = setInterval(warm, 4 * 60 * 1000);
    document.addEventListener("visibilitychange", warm);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", warm);
    };
  }, [url]);
}
