"use client";

import * as React from "react";

// React 19.3(Next.js에 들어 있는 버전)의 <ViewTransition>. 타입 정의(@types/react 19.2)에는 아직 없어서 직접 꺼낸다.
type VTProps = { children: React.ReactNode; enter?: string; exit?: string; default?: string };
const ViewTransition = (React as unknown as { ViewTransition?: React.ComponentType<VTProps> }).ViewTransition;

/**
 * 페이지를 옮길 때 이전 화면은 살짝 위로 사라지고 새 화면은 아래에서 떠오른다 (globals.css 의 .page).
 * 브라우저의 View Transitions API를 쓰므로, 지원하지 않는 브라우저에서는 애니메이션 없이 그냥 넘어간다.
 */
export function PageTransition({ children }: { children: React.ReactNode }) {
  if (!ViewTransition) return <>{children}</>;
  return (
    <ViewTransition enter="page" exit="page" default="none">
      {children}
    </ViewTransition>
  );
}
