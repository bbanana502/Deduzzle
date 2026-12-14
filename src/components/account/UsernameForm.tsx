"use client";

import { useState } from "react";
import { saveUsername } from "@/lib/api";
import { validateUsername } from "@/lib/account";
import { useSubmitLock } from "@/lib/hooks/useSubmitLock";

/** 계정 이름 입력 (처음 만들기 · 바꾸기 공용) */
export function UsernameForm({
  initial,
  submitLabel,
  onSaved,
  onCancel,
}: {
  initial: string;
  submitLabel: string;
  onSaved: (username: string) => void;
  onCancel?: () => void;
}) {
  const [value, setValue] = useState(initial);
  const [error, setError] = useState<string | null>(null);
  const { pending: busy, run } = useSubmitLock();

  async function submit() {
    const invalid = validateUsername(value);
    if (invalid) {
      setError(invalid);
      return;
    }
    setError(null);
    await run(async () => {
      try {
        const r = await saveUsername(value.trim());
        onSaved(r.username);
      } catch (e) {
        setError(e instanceof Error ? e.message : "저장하지 못했어요.");
      }
    });
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-2">
        <span className="font-mono text-lg font-bold text-ink-400">@</span>
        <input
          autoFocus
          value={value}
          maxLength={16}
          onChange={(e) => {
            setValue(e.target.value);
            if (error) setError(null);
          }}
          onKeyDown={(e) => e.key === "Enter" && submit()}
          placeholder="계정 이름"
          aria-label="계정 이름"
          className={`h-14 min-w-0 flex-1 rounded-2xl border-2 px-4 text-lg ${error ? "border-clay-400" : "border-ink-200"} focus:border-sage-500 focus:outline-none dark:border-ink-700 dark:bg-ink-950`}
        />
      </div>
      <p className={`whitespace-pre-line text-sm ${error ? "text-clay-500" : "text-ink-400"}`}>
        {error ?? "한글, 영문, 숫자, 밑줄(_) 2~16자.\n랭킹과 프로필 주소에 쓰여요."}
      </p>
      <div className={`grid gap-2 ${onCancel ? "grid-cols-[auto_1fr]" : ""}`}>
        {onCancel && (
          <button type="button" onClick={onCancel} className="h-12 rounded-2xl px-5 font-semibold text-ink-500 ring-1 ring-ink-200 hover:bg-ink-50 dark:ring-ink-700 dark:hover:bg-ink-800">
            취소
          </button>
        )}
        <button
          type="button"
          onClick={submit}
          disabled={busy}
          className="h-12 rounded-2xl bg-sage-600 font-bold text-white shadow-sm transition hover:bg-sage-500 active:scale-[0.99] disabled:opacity-60"
        >
          {busy ? "저장 중..." : submitLabel}
        </button>
      </div>
    </div>
  );
}
