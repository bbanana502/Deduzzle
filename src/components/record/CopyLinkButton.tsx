"use client";

import { useState } from "react";

/** 지금 페이지 주소 복사 */
export function CopyLinkButton() {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        await navigator.clipboard?.writeText(window.location.href).catch(() => {});
        setCopied(true);
        setTimeout(() => setCopied(false), 1500);
      }}
      className="shrink-0 rounded-full px-4 py-2 text-sm font-semibold text-sage-700 ring-1 ring-ink-200 hover:bg-ink-50 dark:text-sage-300 dark:ring-ink-700 dark:hover:bg-ink-800"
    >
      {copied ? "복사했어요" : "링크 복사"}
    </button>
  );
}
