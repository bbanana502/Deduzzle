"use client";

import { useEffect, useState } from "react";
import { saveUsername } from "@/lib/api";
import { normalizeUsername, USERNAME_MAX, usernameKey, validateUsername } from "@/lib/account";
import { Icon } from "@/components/icons/Icon";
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
  // 입력하는 동안 쓸 수 있는 이름인지 미리 확인 (멈춘 뒤 0.4초)
  const [check, setCheck] = useState<{ name: string; available: boolean; reason: string | null } | null>(null);
  const { pending: busy, run } = useSubmitLock();
  const name = normalizeUsername(value);
  const unchanged = !!initial && usernameKey(initial) === usernameKey(name);

  useEffect(() => {
    if (validateUsername(name) || unchanged) return;
    let alive = true;
    const id = setTimeout(() => {
      fetch(`/api/me/username?name=${encodeURIComponent(name)}`, { cache: "no-store" })
        .then((r) => (r.ok ? r.json() : null))
        .then((b) => alive && b && setCheck({ name, available: b.available, reason: b.reason }))
        .catch(() => {});
    }, 400);
    return () => {
      alive = false;
      clearTimeout(id);
    };
  }, [name, unchanged]);

  const live = check && check.name === name ? check : null;
  const formatError = name ? validateUsername(name) : null;

  async function submit() {
    const invalid = validateUsername(value);
    if (invalid) {
      setError(invalid);
      return;
    }
    setError(null);
    await run(async () => {
      try {
        const r = await saveUsername(name);
        onSaved(r.username);
      } catch (e) {
        setError(e instanceof Error ? e.message : "저장하지 못했어요.");
      }
    });
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-2">
        <input
          autoFocus
          value={value}
          maxLength={USERNAME_MAX + 4}
          onChange={(e) => {
            setValue(e.target.value);
            if (error) setError(null);
          }}
          onKeyDown={(e) => e.key === "Enter" && submit()}
          placeholder="계정 이름"
          aria-label="계정 이름"
          aria-invalid={!!(error || (live && !live.available))}
          className={`h-14 min-w-0 flex-1 rounded-2xl border-2 px-4 text-lg ${
            error || (live && !live.available) ? "border-clay-400" : live?.available ? "border-sage-400" : "border-ink-200"
          } focus:border-sage-500 focus:outline-none dark:border-ink-700 dark:bg-ink-950`}
        />
      </div>
      <div className="flex items-start justify-between gap-3 text-sm">
        <p className={`whitespace-pre-line ${error || formatError || (live && !live.available) ? "text-clay-500" : live?.available ? "text-sage-700 dark:text-sage-300" : "text-ink-400"}`}>
          {error ??
            (name.length > USERNAME_MAX ? formatError : null) ??
            (live && !live.available ? live.reason : null) ??
            (live?.available ? (
              <span className="inline-flex items-center gap-1">
                <Icon name="check" className="h-4 w-4" strokeWidth={2.5} />
                쓸 수 있는 이름이에요
              </span>
            ) : null) ??
            "한글, 영문, 숫자, 밑줄(_), 띄어쓰기 2~12자.\n대소문자·띄어쓰기만 다른 이름은 같은 이름으로 봐요."}
        </p>
        <span className={`shrink-0 tabular-nums ${name.length > USERNAME_MAX ? "text-clay-500" : "text-ink-400"}`}>
          {name.length}/{USERNAME_MAX}
        </span>
      </div>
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
