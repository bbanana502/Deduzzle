"use client";

import { Icon } from "./icons/Icon";
import { DailyCard } from "./daily/DailyCard";
import { AdminEntry } from "./admin/AdminEntry";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signOut, useAuthUser } from "@/lib/supabase/auth";
import { playerName } from "@/lib/guestName";
import { useAccount } from "@/lib/useAccount";
import { readLastSetup, writeEntryChoice, type LastSetup } from "@/lib/entry";
import { useStartGame } from "@/lib/hooks/useStartGame";
import { useEffect, useState } from "react";
import { useGameStore } from "@/store/gameStore";
import { useWarm } from "@/lib/useWarm";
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
    desc: "3~8자리 숫자를 힌트만으로 맞혀요.",
    motion: "feat-search",
  },
  {
    icon: (
      <svg viewBox="0 0 24 24" className={ic}>
        <path d="M9 3h6v4a2 2 0 1 0 4 0h2v6h-3a2 2 0 1 0 0 4h3v4H3v-4h3a2 2 0 1 0 0-4H3V7h2a2 2 0 1 0 4 0V3Z" />
      </svg>
    ),
    title: "찍기 없이 논리로",
    desc: "답은 추론만으로 하나로 정해져요.",
    motion: "feat-wobble",
  },
  {
    icon: (
      <svg viewBox="0 0 24 24" className={ic}>
        <path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16v4ZM13.5 6.5l4 4" />
      </svg>
    ),
    title: "스도쿠처럼 메모",
    desc: "후보 숫자를 적고 a, b로 식을 세워요.",
    motion: "feat-write",
  },
  {
    icon: (
      <svg viewBox="0 0 24 24" className={ic}>
        <path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0V4ZM7 6H4v1a3 3 0 0 0 3 3M17 6h3v1a3 3 0 0 1-3 3" />
      </svg>
    ),
    title: "점수와 랭킹",
    desc: "힌트·오답이 적을수록 높은 점수.",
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
  const needsAccount = !!me && me.accountsReady && !me.username;
  const { pending: quickBusy, start } = useStartGame();
  // 지난번 설정으로 바로 한 판 시작 (설정 화면을 건너뜀). 처음이면 설정 화면으로.
  const [last, setLast] = useState<LastSetup | null>(null);
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => setLast(readLastSetup()), []);
  const [quickFailed, setQuickFailed] = useState(false);
  // 버튼 표시는 예전처럼 한 값으로
  const quick = quickBusy ? "busy" : quickFailed ? "fail" : "idle";
  // 게임 만드는 서버 예열 (첫 "게임 시작"이 느려지지 않게)
  useWarm("/api/games");
  const quickStart = async () => {
    if (!last) return router.push("/play");
    setQuickFailed(false);
    try {
      const name = playerName(user, me?.username) ?? "플레이어";
      if (await start({ digitCount: last.digitCount, hintAmount: last.hintAmount, nickname: name })) router.push("/play");
    } catch {
      setQuickFailed(true);
    }
  };
  const AMOUNT_LABEL = {
    few: "힌트 적음",
    normal: "힌트 적당함",
    many: "힌트 많음",
  } as const;
  // 계정 이름 없이 Google 로그인만 된 상태에서 게스트를 고르면 Google에서 로그아웃하고 게스트로
  const startAsGuest = async () => {
    if (needsAccount) await signOut();
    writeEntryChoice("anon");
    router.push("/play");
  };

  return (
    <div className="relative mx-auto grid min-h-dvh w-full max-w-5xl items-center gap-10 py-10 lg:grid-cols-[1.15fr_1fr] lg:gap-16">
      {/* 관리자 진입: 오른쪽 위 구석 */}
      <div className="absolute right-0 top-4 z-10">
        <AdminEntry />
      </div>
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
              className="rise flex gap-3 rounded-2xl bg-paper/70 p-4 ring-1 ring-ink-200/70 dark:bg-ink-900/60 dark:ring-ink-800"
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

        <DailyCard />
        <div className="-mt-1 grid grid-cols-2 gap-2">
          <Link
            href="/puzzles"
            className="flex items-center justify-center gap-2 rounded-2xl px-3 py-3 text-sm font-semibold text-ink-600 ring-1 ring-ink-200 transition hover:bg-ink-50 dark:text-ink-300 dark:ring-ink-700 dark:hover:bg-ink-800"
          >
            <Icon name="puzzle" className="h-4 w-4 text-sage-600" />
            문제 게시판
          </Link>
          <Link
            href="/make"
            className="flex items-center justify-center gap-2 rounded-2xl px-3 py-3 text-sm font-semibold text-ink-600 ring-1 ring-ink-200 transition hover:bg-ink-50 dark:text-ink-300 dark:ring-ink-700 dark:hover:bg-ink-800"
          >
            <Icon name="addBox" className="h-4 w-4 text-clay-500" />
            문제 만들기
          </Link>
        </div>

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

        {loggedIn && !needsAccount ? (
          // 계정까지 만든 로그인 상태: 로그인 버튼 대신 바로 게임으로 (이름이 없으면 위 Google/게스트 선택이 그대로 보임)
          <div className="flex flex-col gap-3">
            <>
              <button
                type="button"
                onClick={quickStart}
                disabled={quick === "busy"}
                className="choice flex h-16 flex-col items-center justify-center rounded-2xl bg-sage-600 text-white transition hover:-translate-y-0.5 hover:bg-sage-500 hover:shadow-md active:translate-y-0 active:scale-[0.98] disabled:opacity-70"
              >
                <span className="text-base font-bold">
                  {quick === "busy"
                    ? "퍼즐 만드는 중..."
                    : last
                      ? "▶ 바로 게임 시작"
                      : "게임 시작하기 →"}
                </span>
                {last && quick !== "busy" && (
                  <span className="text-xs font-medium text-white/80">
                    {last.digitCount}자리 · {AMOUNT_LABEL[last.hintAmount]}
                  </span>
                )}
              </button>
              {quick === "fail" && (
                <p className="text-center text-xs text-clay-500">
                  게임을 시작하지 못했어요. 다시 눌러 주세요.
                </p>
              )}
              {last && (
                <Link
                  href="/play"
                  className="flex h-12 items-center justify-center gap-2 rounded-2xl bg-sage-50 text-sm font-bold text-sage-700 ring-1 ring-sage-200 transition hover:-translate-y-0.5 hover:bg-sage-100 active:translate-y-0 active:scale-[0.98] dark:bg-sage-950/40 dark:text-sage-200 dark:ring-sage-800 dark:hover:bg-sage-900/60"
                >
                  <svg viewBox="0 0 24 24" aria-hidden className="h-4 w-4 fill-none stroke-current stroke-2 [stroke-linecap:round]">
                    <path d="M4 7h10M18 7h2M4 17h4M12 17h8" />
                    <circle cx="16" cy="7" r="2" />
                    <circle cx="10" cy="17" r="2" />
                  </svg>
                  다른 설정으로 시작
                </Link>
              )}
            </>
            <div className="grid grid-cols-2 gap-2">
              <Link
                href="/leaderboard"
                className="flex h-12 items-center justify-center rounded-2xl text-sm font-semibold text-ink-600 ring-1 ring-ink-200 transition hover:bg-ink-50 dark:text-ink-300 dark:ring-ink-700 dark:hover:bg-ink-800"
              >
                리더보드
              </Link>
              <Link
                href="/me"
                className="flex h-12 items-center justify-center rounded-2xl text-sm font-semibold text-ink-600 ring-1 ring-ink-200 transition hover:bg-ink-50 dark:text-ink-300 dark:ring-ink-700 dark:hover:bg-ink-800"
              >
                내 기록
              </Link>
            </div>
            <button
              type="button"
              onClick={async () => {
                await signOut();
                writeEntryChoice(null);
              }}
              className="self-center rounded-full px-3 py-1 text-xs font-medium text-ink-400 transition hover:bg-ink-100 hover:text-ink-600 dark:hover:bg-ink-800"
            >
              로그아웃
            </button>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            <button
              type="button"
              // 이미 Google로 로그인했는데 계정 이름만 없으면 OAuth 없이 계정 만들기로
              onClick={() =>
                needsAccount ? router.push("/me?next=/play") : login()
              }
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

        <div className="flex gap-3 self-center text-[11px] text-ink-400">
          <Link href="/privacy" className="underline-offset-2 hover:text-ink-600 hover:underline">
            개인정보처리방침
          </Link>
          <Link href="/contact/new" className="underline-offset-2 hover:text-ink-600 hover:underline">
            문의하기
          </Link>
        </div>
      </section>
    </div>
  );
}
