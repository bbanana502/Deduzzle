"use client";

import Link from "next/link";
import type { CSSProperties } from "react";
import { Logo } from "./Logo";
import { GoogleMark } from "./auth/GoogleMark";
import { LoginNotice, useLoginFlow } from "./auth/useLoginFlow";

// 맛보기 줄: 정답 7 3 6 8 3 을 추리해 가는 모습 (맞힘 / 자리만 다름 / 아직 모름)
const PREVIEW: { d: string; tone: "exact" | "present" | "unknown" }[] = [
  { d: "7", tone: "exact" },
  { d: "3", tone: "present" },
  { d: "?", tone: "unknown" },
  { d: "8", tone: "exact" },
  { d: "?", tone: "unknown" },
];
const TONE = {
  exact: "bg-sage-600 text-white",
  present: "bg-mustard-400 text-white",
  unknown: "bg-paper text-ink-400 ring-1 ring-ink-200 dark:bg-ink-900 dark:ring-ink-700",
};

const rise = (i: number) => ({ "--d": `${i * 0.08}s` }) as CSSProperties;

/** 첫 진입 화면: Google로 시작 / 익명으로 바로 플레이 */
export function WelcomeScreen({ onAnonymous }: { onAnonymous: () => void }) {
  const { busy, notice, clearNotice, login } = useLoginFlow();

  return (
    <div className="mx-auto flex min-h-[calc(100dvh-4rem)] w-full max-w-sm flex-col items-center justify-center gap-8 py-8">
      <div className="flex flex-col items-center gap-4 text-center">
        <div className="rise" style={rise(0)}>
          <Logo size={88} className="rounded-[22px] shadow-lg shadow-sage-900/15" />
        </div>
        <h1 className="rise text-4xl font-bold tracking-tight text-ink-900 sm:text-5xl dark:text-white" style={rise(1)}>
          Deduzzle
        </h1>
        <p className="rise text-base text-ink-500 dark:text-ink-400" style={rise(2)}>
          찍지 말고, 힌트를 엮어서
          <br />
          숨겨진 숫자를 추리하세요.
        </p>
      </div>

      <div className="flex gap-2" aria-hidden>
        {PREVIEW.map((p, i) => (
          <span
            key={i}
            className={`pop flex h-14 w-12 items-center justify-center rounded-xl font-mono text-2xl font-bold ${TONE[p.tone]}`}
            style={{ "--d": `${0.3 + i * 0.07}s` } as CSSProperties}
          >
            {p.d}
          </span>
        ))}
      </div>

      <div className="rise flex w-full flex-col gap-3" style={rise(5)}>
        <button
          type="button"
          onClick={() => login()}
          disabled={busy}
          className="flex h-16 items-center justify-center gap-3 rounded-2xl bg-paper text-lg font-bold text-ink-800 shadow-sm ring-1 ring-ink-200 transition hover:-translate-y-0.5 hover:shadow-md active:translate-y-0 active:scale-[0.99] disabled:opacity-60 dark:bg-ink-900 dark:text-ink-100 dark:ring-ink-700"
        >
          <GoogleMark className="h-6 w-6" />
          {busy ? "Google로 이동 중..." : "Google로 시작하기"}
        </button>
        <p className="text-center text-xs text-ink-400">기록이 계정에 저장돼 어느 기기에서든 이어져요.</p>

        <div className="my-1 flex items-center gap-3 text-xs text-ink-400">
          <span className="h-px flex-1 bg-ink-200 dark:bg-ink-800" />
          또는
          <span className="h-px flex-1 bg-ink-200 dark:bg-ink-800" />
        </div>

        <button
          type="button"
          onClick={onAnonymous}
          className="h-16 rounded-2xl bg-sage-600 text-lg font-bold text-white shadow-sm transition hover:-translate-y-0.5 hover:bg-sage-500 hover:shadow-md active:translate-y-0 active:scale-[0.99]"
        >
          익명으로 바로 플레이
        </button>
        <p className="text-center text-xs text-ink-400">
          로그인 없이 바로 시작해요. 나중에 Google로 로그인하면
          <br />
          지금까지의 기록이 그대로 이어져요.
        </p>

        <div className="flex justify-center">
          <LoginNotice notice={notice} onClose={clearNotice} onUseExisting={() => login(true)} align="center" />
        </div>
      </div>

      <Link href="/privacy" className="rise text-xs text-ink-400 underline-offset-2 hover:underline" style={rise(7)}>
        개인정보처리방침
      </Link>
    </div>
  );
}
