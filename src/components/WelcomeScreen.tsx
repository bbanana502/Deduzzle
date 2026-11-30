"use client";

import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { AnimatedLogo } from "./AnimatedLogo";
import { GoogleMark } from "./auth/GoogleMark";
import { LoginNotice, useLoginFlow } from "./auth/useLoginFlow";

const rise = (i: number) => ({ "--d": `${i * 0.08}s` }) as CSSProperties;
const ic = "h-6 w-6 fill-none stroke-current stroke-[1.8] [stroke-linecap:round] [stroke-linejoin:round]";

const FEATURES: { icon: ReactNode; title: string; desc: string; motion: string }[] = [
  {
    icon: (
      <svg viewBox="0 0 24 24" className={ic}>
        <circle cx="11" cy="11" r="6.5" />
        <path d="m20 20-4.2-4.2M8.5 11h5M11 8.5v5" />
      </svg>
    ),
    title: "힌트로 추리",
    desc: "숨겨진 3~8자리 숫자를 몇 개의 힌트만으로 맞혀요.",
    motion: "feat-search",
  },
  {
    icon: (
      <svg viewBox="0 0 24 24" className={ic}>
        <path d="M9 3h6v4a2 2 0 1 0 4 0h2v6h-3a2 2 0 1 0 0 4h3v4H3v-4h3a2 2 0 1 0 0-4H3V7h2a2 2 0 1 0 4 0V3Z" />
      </svg>
    ),
    title: "찍기 없이 논리로",
    desc: "모든 퍼즐은 추론만으로 답이 하나로 정해져요.",
    motion: "feat-wobble",
  },
  {
    icon: (
      <svg viewBox="0 0 24 24" className={ic}>
        <path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16v4ZM13.5 6.5l4 4" />
      </svg>
    ),
    title: "스도쿠처럼 메모",
    desc: "숫자 메모·문자 메모로 경우의 수를 지워 나가요.",
    motion: "feat-write",
  },
  {
    icon: (
      <svg viewBox="0 0 24 24" className={ic}>
        <path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0V4ZM7 6H4v1a3 3 0 0 0 3 3M17 6h3v1a3 3 0 0 1-3 3" />
      </svg>
    ),
    title: "점수와 랭킹",
    desc: "힌트와 오답을 줄일수록 높은 점수를 받아요.",
    motion: "feat-bounce",
  },
];

// 맛보기 줄: 정답 7 3 6 8 3 을 추리해 가는 모습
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

/** 첫 진입 화면: 왼쪽 서비스 소개 / 오른쪽 Google로 시작 · 익명으로 플레이 */
export function WelcomeScreen({ onAnonymous }: { onAnonymous: () => void }) {
  const { busy, notice, clearNotice, login } = useLoginFlow();

  return (
    <div className="mx-auto grid min-h-dvh w-full max-w-5xl items-center gap-10 py-10 lg:grid-cols-[1.15fr_1fr] lg:gap-16">
      {/* ---- 왼쪽: 서비스 소개 */}
      <section className="flex flex-col gap-7">
        <div className="flex items-center gap-4">
          <div className="rise" style={rise(0)}>
            <AnimatedLogo size={84} className="drop-shadow-[0_10px_20px_rgb(70_93_63/0.25)]" />
          </div>
          <div className="rise" style={rise(1)}>
            <h1 className="text-4xl font-bold tracking-tight text-ink-900 sm:text-5xl dark:text-white">Deduzzle</h1>
            <p className="mt-1 text-sm font-medium text-sage-700 dark:text-sage-300">숫자 추리 로직 퍼즐</p>
          </div>
        </div>

        <p className="rise text-lg leading-relaxed text-ink-600 dark:text-ink-300" style={rise(2)}>
          찍지 말고, 힌트를 엮어서
          <br className="hidden sm:block" /> 숨겨진 숫자를 추리하세요.
        </p>

        <div className="flex gap-2" aria-hidden>
          {PREVIEW.map((p, i) => (
            <span
              key={i}
              className={`pop flex h-12 w-11 items-center justify-center rounded-xl font-mono text-xl font-bold sm:h-14 sm:w-12 sm:text-2xl ${TONE[p.tone]}`}
              style={{ "--d": `${0.3 + i * 0.07}s` } as CSSProperties}
            >
              {p.d}
            </span>
          ))}
        </div>

        <ul className="grid gap-3 sm:grid-cols-2">
          {FEATURES.map((f, i) => (
            <li
              key={f.title}
              className="rise group flex gap-3 rounded-2xl bg-paper/70 p-4 ring-1 ring-ink-200/70 transition hover:bg-paper hover:ring-sage-300 dark:bg-ink-900/60 dark:ring-ink-800"
              style={rise(3 + i)}
            >
              <span
                className={`feat-icon ${f.motion} flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-sage-100 text-sage-700 dark:bg-sage-900/60 dark:text-sage-300`}
                style={{ "--i": i } as CSSProperties}
              >
                {f.icon}
              </span>
              <span>
                <span className="block font-bold text-ink-800 dark:text-ink-100">{f.title}</span>
                <span className="mt-0.5 block text-sm leading-snug text-ink-500 dark:text-ink-400">{f.desc}</span>
              </span>
            </li>
          ))}
        </ul>
      </section>

      {/* ---- 오른쪽: 시작 방법 선택 */}
      <section
        className="rise flex flex-col gap-5 rounded-[28px] bg-paper p-6 shadow-sm ring-1 ring-ink-200 sm:p-8 dark:bg-ink-900 dark:ring-ink-800"
        style={rise(4)}
      >
        <div>
          <h2 className="text-2xl font-bold text-ink-900 dark:text-white">지금 시작하기</h2>
          <p className="mt-1 text-sm text-ink-500 dark:text-ink-400">어떻게 플레이할지 골라 주세요.</p>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => login()}
            disabled={busy}
            className="choice group flex flex-col items-center gap-3 rounded-2xl bg-background px-3 py-6 text-center ring-1 ring-ink-200 transition hover:-translate-y-1 hover:shadow-lg hover:ring-ink-300 active:translate-y-0 active:scale-[0.98] disabled:opacity-60 dark:ring-ink-700"
          >
            <span className="choice-icon choice-google flex h-14 w-14 items-center justify-center rounded-2xl bg-paper shadow-sm ring-1 ring-ink-200 dark:bg-ink-800 dark:ring-ink-700">
              <GoogleMark className="h-7 w-7" />
            </span>
            <span className="text-base font-bold text-ink-800 sm:text-lg dark:text-ink-100">{busy ? "이동 중..." : "Google로 시작"}</span>
            <span className="text-xs leading-snug text-ink-500 dark:text-ink-400">기록이 계정에 저장돼 어느 기기에서든 이어져요</span>
          </button>

          <button
            type="button"
            onClick={onAnonymous}
            className="choice group flex flex-col items-center gap-3 rounded-2xl bg-sage-600 px-3 py-6 text-center text-white transition hover:-translate-y-1 hover:bg-sage-500 hover:shadow-lg active:translate-y-0 active:scale-[0.98]"
          >
            <span className="choice-icon choice-anon flex h-14 w-14 items-center justify-center rounded-2xl bg-white/15">
              <svg viewBox="0 0 24 24" className="h-7 w-7 fill-none stroke-current stroke-[1.8] [stroke-linecap:round] [stroke-linejoin:round]">
                <path d="M3 11h18M5 11l1.6-5.2A1 1 0 0 1 7.6 5h8.8a1 1 0 0 1 1 .8L19 11" />
                <circle cx="7.5" cy="16" r="2.8" />
                <circle cx="16.5" cy="16" r="2.8" />
                <path d="M10.3 16c1.1-.8 2.3-.8 3.4 0" />
              </svg>
            </span>
            <span className="text-base font-bold sm:text-lg">익명으로 플레이</span>
            <span className="text-xs leading-snug text-sage-100">로그인 없이 지금 바로 시작해요</span>
          </button>
        </div>

        <p className="rounded-2xl bg-mustard-50 px-4 py-3 text-center text-xs leading-relaxed text-mustard-800 dark:bg-mustard-950/50 dark:text-mustard-200">
          익명으로 시작해도 나중에 Google로 로그인하면
          <br />
          지금까지의 기록과 랭킹이 그대로 이어져요.
        </p>

        <div className="flex justify-center">
          <LoginNotice notice={notice} onClose={clearNotice} onUseExisting={() => login(true)} align="center" />
        </div>

        <Link href="/privacy" className="self-center text-xs text-ink-400 underline-offset-2 hover:underline">
          개인정보처리방침
        </Link>
      </section>
    </div>
  );
}
