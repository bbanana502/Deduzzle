"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuthUser } from "@/lib/supabase/auth";
import { useAccount } from "@/lib/useAccount";
import { writeEntryChoice } from "@/lib/entry";
import { useGameStore } from "@/store/gameStore";
import type { CSSProperties, ReactNode } from "react";
import { AnimatedLogo } from "./AnimatedLogo";
import { PreviewTiles } from "./PreviewTiles";
import { GoogleMark } from "./auth/GoogleMark";
import { LoginNotice, useLoginFlow } from "./auth/useLoginFlow";

const rise = (i: number) => ({ "--d": `${i * 0.08}s` }) as CSSProperties;
const ic =
  "h-6 w-6 fill-none stroke-current stroke-[1.8] [stroke-linecap:round] [stroke-linejoin:round]";

const FEATURES: {
  icon: ReactNode;
  title: string;
  desc: string;
  motion: string;
}[] = [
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

/**
 * 처음 화면(/): 왼쪽 서비스 소개 / 오른쪽 시작하기.
 * - 로그인 전: Google로 시작 · 게스트로 시작
 * - Google 로그인됨: 내 계정으로 바로 시작 (+ 내 프로필)
 * 게임은 /play 에서 진행한다.
 */
export function WelcomeScreen() {
  const router = useRouter();
  const user = useAuthUser();
  const { me } = useAccount(user);
  const { busy, notice, clearNotice, login } = useLoginFlow();
  const loggedIn = !!user && !user.isAnonymous;
  const playing = useGameStore((st) => st.phase === "playing");
  const startAsGuest = () => {
    writeEntryChoice("anon");
    router.push("/play");
  };

  return (
    <div className="mx-auto grid min-h-dvh w-full max-w-5xl items-center gap-10 py-10 lg:grid-cols-[1.15fr_1fr] lg:gap-16">
      {/* ---- 왼쪽: 서비스 소개 */}
      <section className="flex flex-col gap-7">
        <div className="flex items-center gap-4">
          <div className="rise" style={rise(0)}>
            <AnimatedLogo
              size={84}
              className="drop-shadow-[0_10px_20px_rgb(70_93_63/0.25)]"
            />
          </div>
          <div className="rise" style={rise(1)}>
            <h1 className="text-4xl font-bold tracking-tight text-ink-900 sm:text-5xl dark:text-white">
              Deduzzle
            </h1>
            <p className="mt-1 text-sm font-medium text-sage-700 dark:text-sage-300">
              숫자 추리 로직 퍼즐
            </p>
          </div>
        </div>

        <p
          className="rise text-lg leading-relaxed text-ink-600 dark:text-ink-300"
          style={rise(2)}
        >
          찍지 말고, 힌트를 엮어서
          <br className="hidden sm:block" /> 숨겨진 숫자를 추리하세요.
        </p>

        <PreviewTiles />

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
                <span className="block font-bold text-ink-800 dark:text-ink-100">
                  {f.title}
                </span>
                <span className="mt-0.5 block text-sm leading-snug text-ink-500 dark:text-ink-400">
                  {f.desc}
                </span>
              </span>
            </li>
          ))}
        </ul>
      </section>

      {/* ---- 오른쪽: 시작 방법 선택 */}
      <section
        className="rise mx-auto flex w-full max-w-md flex-col gap-4 rounded-[28px] bg-paper p-6 sm:p-7 shadow-sm ring-1 ring-ink-200 dark:bg-ink-900 dark:ring-ink-800"
        style={rise(4)}
      >
        <h2 className="text-xl font-bold text-ink-900 dark:text-white">
          시작하기
        </h2>

        {/* 게임 중에 뒤로 가기 등으로 나왔으면: 상태가 메모리에 남아 있으니 이어서 풀기 */}
        {playing && (
          <Link
            href="/play"
            className="flex items-center justify-between gap-3 rounded-2xl bg-mustard-50 px-4 py-3 text-sm font-semibold text-mustard-800 ring-1 ring-mustard-200 transition hover:bg-mustard-100 dark:bg-mustard-950/50 dark:text-mustard-200 dark:ring-mustard-800"
          >
            풀던 게임이 있어요
            <span className="font-bold">이어서 풀기 →</span>
          </Link>
        )}

        {loggedIn ? (
          <div className="flex flex-col gap-3">
            <div className="flex items-center gap-3 rounded-2xl bg-sage-50 px-4 py-3 dark:bg-sage-950/50">
              {user.avatarUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={user.avatarUrl}
                  alt=""
                  className="h-10 w-10 rounded-full"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-sage-600 font-bold text-white">
                  {(me?.username ?? user.name ?? "?").slice(0, 1)}
                </span>
              )}
              <div className="min-w-0">
                <p className="text-xs font-semibold text-sage-700 dark:text-sage-300">
                  어서 오세요
                </p>
                <p className="truncate font-bold text-ink-800 dark:text-ink-100">
                  {me?.username ?? user.name ?? "Google 계정"}
                </p>
              </div>
            </div>
            <Link
              href={me && me.accountsReady && !me.username ? "/me?next=/play" : "/play"}
              className="choice flex h-14 items-center justify-center gap-2 rounded-2xl bg-sage-600 text-base font-bold text-white transition hover:-translate-y-0.5 hover:bg-sage-500 hover:shadow-md active:translate-y-0 active:scale-[0.98]"
            >
              게임 시작하기
              <svg
                viewBox="0 0 24 24"
                className="h-5 w-5 fill-none stroke-current stroke-2 [stroke-linecap:round] [stroke-linejoin:round]"
              >
                <path d="M5 12h14M13 6l6 6-6 6" />
              </svg>
            </Link>
            <Link
              href="/me"
              className="flex h-12 items-center justify-center rounded-2xl text-sm font-semibold text-ink-600 ring-1 ring-ink-200 transition hover:bg-ink-50 dark:text-ink-300 dark:ring-ink-700 dark:hover:bg-ink-800"
            >
              내 프로필 · 게임 기록
            </Link>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            <button
              type="button"
              onClick={() => login()}
              disabled={busy}
              className="choice flex h-14 items-center justify-center gap-3 rounded-2xl bg-background text-base font-bold text-ink-800 ring-1 ring-ink-200 transition hover:-translate-y-0.5 hover:bg-paper hover:shadow-md hover:ring-ink-300 active:translate-y-0 active:scale-[0.98] disabled:opacity-60 dark:text-ink-100 dark:ring-ink-700"
            >
              <span className="choice-icon choice-google flex">
                <GoogleMark className="h-6 w-6" />
              </span>
              {busy ? "Google로 이동 중..." : "Google로 시작하기"}
            </button>

            <button
              type="button"
              onClick={startAsGuest}
              className="choice flex h-14 items-center justify-center gap-3 rounded-2xl bg-sage-600 text-base font-bold text-white transition hover:-translate-y-0.5 hover:bg-sage-500 hover:shadow-md active:translate-y-0 active:scale-[0.98]"
            >
              <span className="choice-icon choice-anon flex">
                {/* 게스트: 사람 + 반짝 (가볍게 들어가는 느낌) */}
                <svg
                  viewBox="0 0 24 24"
                  className="h-6 w-6 fill-none stroke-current stroke-2 [stroke-linecap:round] [stroke-linejoin:round]"
                >
                  <circle cx="10" cy="8" r="3.5" />
                  <path d="M3.5 20a6.5 6.5 0 0 1 13 0" />
                  <path d="M19 3v4M17 5h4" />
                </svg>
              </span>
              게스트로 시작하기
            </button>
          </div>
        )}

        <div className="flex justify-center empty:hidden">
          <LoginNotice
            notice={notice}
            onClose={clearNotice}
            onUseExisting={() => login(true)}
            align="center"
          />
        </div>

        <Link
          href="/privacy"
          className="self-center text-[11px] text-ink-400 underline-offset-2 hover:text-ink-600 hover:underline"
        >
          개인정보처리방침
        </Link>
      </section>
    </div>
  );
}
