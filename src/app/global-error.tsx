"use client";

import "./globals.css";
import { ErrorScreen } from "@/components/feedback/ErrorScreen";

/** 루트 레이아웃까지 깨졌을 때. 레이아웃을 대신하므로 html·body·스타일을 직접 갖는다 */
export default function GlobalError({ error, retry }: { error: Error & { digest?: string }; retry: () => void }) {
  return (
    <html lang="ko">
      <body className="min-h-full bg-background antialiased">
        <title>오류 · Deduzzle</title>
        <ErrorScreen error={error} retry={retry} title="앱을 불러오지 못했어요" />
      </body>
    </html>
  );
}
