"use client";

import { useEffect, useState } from "react";

/** 로딩 중 자리 표시용 회색 블록 (실제 내용과 비슷한 크기로 써서 화면이 덜컹거리지 않게) */
export function Skeleton({ className = "" }: { className?: string }) {
  return <div aria-hidden className={`animate-pulse rounded-xl bg-ink-100 dark:bg-ink-800 ${className}`} />;
}

/**
 * 로딩이 오래 걸리면(기본 5초) 안내 문구를 띄운다.
 * 무료 DB가 잠들어 있다가 깨어나는 동안 첫 요청이 수십 초 걸릴 수 있어서.
 */
export function SlowNotice({ afterMs = 5000 }: { afterMs?: number }) {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const id = setTimeout(() => setSlow(true), afterMs);
    return () => clearTimeout(id);
  }, [afterMs]);
  if (!slow) return null;
  return (
    <p role="status" className="text-center text-sm text-ink-500 dark:text-ink-400">
      평소보다 오래 걸리고 있어요. 서버를 깨우는 중이니 잠시만 기다려 주세요…
    </p>
  );
}

/** 스켈레톤을 감싸는 틀: 스크린리더에는 "불러오는 중"으로 읽히고, 오래 걸리면 안내 문구 */
export function LoadingFrame({ label = "불러오는 중", children, className = "" }: { label?: string; children: React.ReactNode; className?: string }) {
  return (
    <div role="status" aria-busy="true" aria-label={label} className={`flex flex-col gap-4 ${className}`}>
      {children}
      <SlowNotice />
    </div>
  );
}
