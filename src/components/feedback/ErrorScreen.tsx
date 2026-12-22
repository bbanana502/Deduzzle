"use client";

import Link from "next/link";
import { useEffect } from "react";

/** 오류 객체를 사람이 읽을 수 있는 설명으로 */
export function describeError(error: Error & { digest?: string }) {
  const msg = error.message ?? "";
  if (/fetch|network|Failed to fetch|Load failed/i.test(msg)) return "서버에 연결하지 못했어요. 인터넷 연결을 확인해 주세요.";
  if (/ChunkLoadError|Loading chunk/i.test(msg)) return "새 버전이 배포돼서 화면 파일을 불러오지 못했어요. 새로고침하면 해결돼요.";
  // 서버 컴포넌트 오류는 운영 환경에서 내용이 가려진 채 digest만 온다
  if (error.digest || !msg) return "화면을 그리는 중에 예상하지 못한 문제가 생겼어요.";
  return msg;
}

/**
 * 하얀 화면 대신 보여주는 오류 화면: 무슨 일인지 + 다시 시도 + 처음으로.
 * error.tsx / global-error.tsx 에서 쓴다.
 */
export function ErrorScreen({
  error,
  retry,
  title = "문제가 생겼어요",
}: {
  error: Error & { digest?: string };
  retry: () => void;
  title?: string;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main role="alert" className="mx-auto flex min-h-dvh w-full max-w-md flex-col items-center justify-center gap-5 px-6 py-12 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-clay-100 text-clay-600 dark:bg-clay-950/50 dark:text-clay-400">
        <svg viewBox="0 0 24 24" className="h-8 w-8 fill-none stroke-current stroke-2 [stroke-linecap:round] [stroke-linejoin:round]">
          <path d="M12 9v4M12 17h.01M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z" />
        </svg>
      </div>
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-bold text-ink-900 dark:text-ink-50">{title}</h1>
        <p className="text-[15px] leading-relaxed text-ink-600 dark:text-ink-300">{describeError(error)}</p>
        {error.digest && <p className="font-mono text-xs text-ink-400">오류 코드: {error.digest}</p>}
      </div>
      <div className="flex w-full flex-col gap-2">
        <button
          type="button"
          onClick={() => retry()}
          className="h-14 rounded-2xl bg-sage-600 text-lg font-bold text-white shadow-sm transition hover:bg-sage-500 active:scale-[0.99]"
        >
          다시 시도
        </button>
        <Link href="/" className="flex h-12 items-center justify-center rounded-2xl text-base font-semibold text-ink-600 hover:bg-ink-100 dark:text-ink-300 dark:hover:bg-ink-800">
          처음 화면으로
        </Link>
      </div>
      <p className="text-xs text-ink-400">
        계속 같은 문제가 생기면{" "}
        <Link href="/contact/new" className="underline underline-offset-2">
          문의
        </Link>
        로 알려 주세요.
      </p>
    </main>
  );
}
