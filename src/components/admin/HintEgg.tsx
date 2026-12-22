"use client";

import { useEffect, useRef, useState } from "react";

/**
 * 비밀번호 힌트 이스터 에그: 화면 오른쪽 아래 구석의 거의 안 보이는 점.
 * 2초 안에 세 번 누르면 힌트를 서버에서 받아와 가운데에 띄운다. 바깥을 누르거나 Esc로 닫힌다.
 */
export function HintEgg() {
  const [hint, setHint] = useState<string | null>(null);
  const clicks = useRef<number[]>([]);

  useEffect(() => {
    if (!hint) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setHint(null);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [hint]);

  const tap = async () => {
    const now = Date.now();
    clicks.current = [...clicks.current.filter((t) => now - t < 2000), now];
    if (clicks.current.length < 3) return;
    clicks.current = [];
    const res = await fetch("/api/admin/login", { cache: "no-store" }).catch(() => null);
    const body = res?.ok ? await res.json().catch(() => null) : null;
    if (body?.hint) setHint(body.hint);
  };

  return (
    <>
      <button
        type="button"
        onClick={tap}
        tabIndex={-1}
        aria-hidden
        className="fixed bottom-2 right-2 z-10 flex h-8 w-8 items-center justify-center"
      >
        <span className="h-1.5 w-1.5 rounded-full bg-ink-300/40 dark:bg-ink-600/40" />
      </button>

      {hint && (
        <div
          role="dialog"
          aria-label="비밀번호 힌트"
          onClick={() => setHint(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink-900/40 p-4 backdrop-blur-sm"
        >
          <div className="rise max-w-sm rounded-3xl bg-paper px-8 py-7 text-center shadow-xl dark:bg-ink-900">
            <p className="text-xs font-semibold tracking-widest text-ink-400">HINT</p>
            <p className="mt-2 text-lg font-bold text-ink-800 dark:text-ink-100">{hint}</p>
            <p className="mt-4 text-xs text-ink-400">아무 곳이나 누르면 닫혀요</p>
          </div>
        </div>
      )}
    </>
  );
}
