"use client";

import { ErrorScreen } from "@/components/feedback/ErrorScreen";

/** 페이지에서 예상하지 못한 오류가 나면 하얀 화면 대신 이 화면 (레이아웃은 그대로 유지) */
export default function Error({ error, retry }: { error: Error & { digest?: string }; retry: () => void }) {
  return <ErrorScreen error={error} retry={retry} />;
}
