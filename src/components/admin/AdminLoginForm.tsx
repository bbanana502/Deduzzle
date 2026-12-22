"use client";

import { markAdminTab } from "@/lib/adminTab";
import { toQwerty } from "@/lib/qwerty";
import { Icon } from "@/components/icons/Icon";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useSubmitLock } from "@/lib/hooks/useSubmitLock";
import { GoogleMark } from "../auth/GoogleMark";
import { LoginNotice, useLoginFlow } from "../auth/useLoginFlow";

const card =
  "mx-auto flex w-full max-w-sm flex-col gap-3 rounded-3xl border border-ink-200 bg-paper p-7 shadow-sm dark:border-ink-800 dark:bg-ink-900";
const googleBtn =
  "inline-flex h-12 items-center justify-center gap-2 rounded-2xl bg-paper font-bold text-ink-800 ring-1 ring-ink-200 transition hover:bg-ink-50 disabled:opacity-60 dark:bg-ink-900 dark:text-ink-100 dark:ring-ink-700";

function Steps({ step }: { step: 1 | 2 }) {
  const dot = (n: 1 | 2, label: string) => (
    <span className={`flex items-center gap-1.5 ${step >= n ? "text-sage-700 dark:text-sage-300" : "text-ink-300"}`}>
      <span className={`flex h-5 w-5 items-center justify-center rounded-full text-[11px] font-bold ${step > n ? "bg-sage-600 text-white" : step === n ? "ring-2 ring-sage-600" : "ring-1 ring-ink-300"}`}>
        {step > n ? <Icon name="check" className="h-3 w-3" strokeWidth={3} /> : n}
      </span>
      {label}
    </span>
  );
  return (
    <div className="mb-1 flex items-center justify-center gap-3 text-xs font-semibold">
      {dot(1, "Google 계정")}
      <span className="h-px w-6 bg-ink-200" />
      {dot(2, "인증 비밀번호")}
    </div>
  );
}

/**
 * 관리자 로그인 2단계
 * 1) 관리자 Google 계정으로 로그인 (다른 계정이면 바꾸기)
 * 2) 추가 인증 비밀번호
 */
export function AdminLoginForm({ googleEmail, isAdminAccount }: { googleEmail: string | null; isAdminAccount: boolean }) {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const { pending, run } = useSubmitLock();
  const { busy, notice, clearNotice, login } = useLoginFlow();
  // 관리자 화면은 게스트 기록과 합치지 않고 바로 그 Google 계정으로 로그인한다
  const google = (selectAccount: boolean) => login(true, selectAccount, "/admin/login");

  if (!googleEmail || !isAdminAccount) {
    return (
      <div className={card}>
        <Steps step={1} />
        <h1 className="text-center text-xl font-bold text-ink-900 dark:text-ink-50">관리자 로그인</h1>
        {googleEmail ? (
          <p className="rounded-xl bg-clay-50 px-3 py-2 text-center text-sm text-clay-700 dark:bg-clay-950/40 dark:text-clay-200">
            <b>{googleEmail}</b> 은(는) 관리자 계정이 아니에요.
          </p>
        ) : (
          <p className="text-center text-sm text-ink-500 dark:text-ink-400">먼저 관리자 Google 계정으로 로그인해 주세요.</p>
        )}
        <button type="button" onClick={() => google(!!googleEmail)} disabled={busy} className={googleBtn}>
          <GoogleMark />
          {busy ? "이동 중..." : googleEmail ? "다른 Google 계정으로 로그인" : "Google로 로그인"}
        </button>
        <LoginNotice notice={notice} onClose={clearNotice} onUseExisting={() => google(false)} align="center" />
      </div>
    );
  }

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    run(async () => {
      setError(null);
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      }).catch(() => null);
      if (res?.ok) {
        markAdminTab();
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
    <form onSubmit={submit} className={card}>
      <Steps step={2} />
      <h1 className="text-center text-xl font-bold text-ink-900 dark:text-ink-50">인증 비밀번호</h1>
      <p className="flex items-center justify-center gap-2 text-sm text-ink-500 dark:text-ink-400">
        <GoogleMark /> {googleEmail}
      </p>
      {/* 비밀번호 관리자가 계정을 알아보도록 숨은 사용자 이름 칸 */}
      <input type="email" autoComplete="username" value={googleEmail} readOnly hidden />
      <input
        type="password"
        autoComplete="current-password"
        autoFocus
        required
        value={password}
        // 영타 고정: 한글 자판 상태로 쳐도 같은 자리의 영문으로 바꿔 넣는다
        onChange={(e) => setPassword(toQwerty(e.target.value))}
        lang="en"
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        placeholder="인증 비밀번호 (영문 자판으로 입력돼요)"
        aria-label="인증 비밀번호"
        className="h-12 w-full rounded-2xl border-2 border-ink-200 bg-paper px-4 text-base focus:border-sage-500 focus:outline-none dark:border-ink-700 dark:bg-ink-950"
      />
      {error && <p className="text-sm text-clay-500">{error}</p>}
      <button
        type="submit"
        disabled={pending}
        className="mt-1 h-12 rounded-2xl bg-sage-600 font-bold text-white transition hover:bg-sage-500 disabled:opacity-60"
      >
        {pending ? "확인 중..." : "관리자 화면 열기"}
      </button>
      <button type="button" onClick={() => google(true)} disabled={busy} className="text-xs text-ink-400 hover:underline">
        다른 Google 계정으로 바꾸기
      </button>
    </form>
  );
}
