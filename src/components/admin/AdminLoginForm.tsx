"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useSubmitLock } from "@/lib/hooks/useSubmitLock";

const input =
  "h-12 w-full rounded-2xl border-2 border-ink-200 bg-paper px-4 text-base focus:border-sage-500 focus:outline-none dark:border-ink-700 dark:bg-ink-950";

/** 관리자 로그인: 이메일 + 비밀번호 */
export function AdminLoginForm({ hint }: { hint: string | null }) {
  const [showHint, setShowHint] = useState(false);
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const { pending, run } = useSubmitLock();

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    run(async () => {
      setError(null);
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      }).catch(() => null);
      if (res?.ok) {
        router.replace("/admin");
        router.refresh();
        return;
      }
      const body = await res?.json().catch(() => null);
      setError(body?.error ?? "로그인하지 못했어요. 다시 시도해 주세요.");
      setPassword("");
    });
  };

  return (
    <form
      onSubmit={submit}
      className="mx-auto flex w-full max-w-sm flex-col gap-3 rounded-3xl border border-ink-200 bg-paper p-7 shadow-sm dark:border-ink-800 dark:bg-ink-900"
    >
      <h1 className="mb-1 text-center text-xl font-bold text-ink-900 dark:text-ink-50">관리자 로그인</h1>
      <input
        type="email"
        autoComplete="username"
        required
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder="이메일"
        aria-label="이메일"
        className={input}
      />
      <input
        type="password"
        autoComplete="current-password"
        required
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        placeholder="비밀번호"
        aria-label="비밀번호"
        className={input}
      />
      {hint && (
        <div className="-mt-1 text-sm">
          {showHint ? (
            <p className="rounded-xl bg-ink-50 px-3 py-2 text-ink-600 dark:bg-ink-800 dark:text-ink-300">힌트: {hint}</p>
          ) : (
            <button type="button" onClick={() => setShowHint(true)} className="font-medium text-sage-700 hover:underline dark:text-sage-300">
              비밀번호 힌트 보기
            </button>
          )}
        </div>
      )}
      {error && <p className="text-sm text-clay-500">{error}</p>}
      <button
        type="submit"
        disabled={pending}
        className="mt-1 h-12 rounded-2xl bg-sage-600 font-bold text-white transition hover:bg-sage-500 disabled:opacity-60"
      >
        {pending ? "확인 중..." : "로그인"}
      </button>
    </form>
  );
}
