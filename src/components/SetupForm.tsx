"use client";

import { useEffect, useRef, useState } from "react";
import { useAuthUser } from "@/lib/supabase/auth";
import { useWarm } from "@/lib/useWarm";
import type { HintAmount } from "@/lib/api";
import { useStartGame } from "@/lib/hooks/useStartGame";
import { MIN_DIGITS, MAX_DIGITS } from "@/lib/puzzle/constants";
import { playerName } from "@/lib/guestName";
import { GuestNameNote } from "./account/GuestNameNote";

const DIGIT_OPTIONS = Array.from({ length: MAX_DIGITS - MIN_DIGITS + 1 }, (_, i) => MIN_DIGITS + i);


const AMOUNTS: { value: HintAmount; title: string; desc: string }[] = [
  { value: "few", title: "적음", desc: "힌트 최소\n가장 어려워요" },
  { value: "normal", title: "적당함", desc: "보통\n난이도" },
  { value: "many", title: "많음", desc: "힌트 넉넉\n쉬워요" },
];

/** accountName: 계정 이름을 정한 Google 사용자면 그 이름으로, 게스트는 guest+번호로 기록된다 */
export function SetupForm({ accountName = null }: { accountName?: string | null }) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [hintAmount, setHintAmount] = useState<HintAmount | null>(null);
  const [digitCount, setDigitCount] = useState<number | null>(null);
  // 더블 클릭·Enter 연타에도 시작 요청은 한 번만 (useStartGame 참고)
  const { pending: loading, start } = useStartGame();
  const [error, setError] = useState<string | null>(null);
  // 게임 만드는 서버 예열 (첫 "게임 시작"이 느려지지 않게)
  useWarm("/api/games");
  const user = useAuthUser();

  // "새 게임"으로 돌아왔을 때(스크롤이 내려가 있으면) 홈 위쪽이 아니라 이 설정 카드로 바로 이동
  useEffect(() => {
    if (window.scrollY > 80) rootRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, []);

  // 계정 이름 > 게스트는 guest+번호 (닉네임은 따로 받지 않는다)
  const trimmed = playerName(user, accountName);
  // 자릿수·모드는 기본값 없이 직접 고르게 한다
  const missing = digitCount === null || hintAmount === null || !trimmed;

  async function handleStart() {
    if (digitCount === null || hintAmount === null) {
      setError(digitCount === null ? "몇 자리로 할지 골라주세요." : "힌트 양을 골라주세요.");
      return;
    }
    if (!trimmed) {
      setError("로그인 상태를 확인하는 중이에요. 잠시 후 다시 눌러 주세요.");
      return;
    }
    setError(null);
    try {
      await start({ digitCount, hintAmount, nickname: trimmed });
    } catch (e) {
      setError(e instanceof Error ? e.message : "게임을 시작하지 못했습니다.");
    }
  }

  return (
    <div ref={rootRef} className="mx-auto flex w-full max-w-md scroll-mt-6 flex-col gap-7 rounded-3xl border border-ink-200 bg-paper p-6 shadow-sm sm:p-8 dark:border-ink-800 dark:bg-ink-900">
      <div>
        <h2 className="mb-3 text-base font-bold text-ink-800 dark:text-ink-100">몇 자리로 할까요?</h2>
        <div className="grid grid-cols-6 gap-2">
          {DIGIT_OPTIONS.map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => {
                setDigitCount(n);
                if (error) setError(null);
              }}
              aria-pressed={digitCount === n}
              className={`h-14 rounded-2xl font-mono text-2xl font-bold transition active:scale-95 ${
                digitCount === n
                  ? "bg-sage-600 text-white shadow-sm"
                  : "bg-ink-100 text-ink-600 hover:bg-ink-200 dark:bg-ink-800 dark:text-ink-300"
              }`}
            >
              {n}
            </button>
          ))}
        </div>
        <p className="mt-2 text-sm text-ink-500 dark:text-ink-400">
          같은 숫자가 여러 번 나올 수 있어요.
        </p>
      </div>

      <div>
        <h2 className="mb-3 text-base font-bold text-ink-800 dark:text-ink-100">힌트 양</h2>
        <div className="grid grid-cols-3 gap-2">
          {AMOUNTS.map((a) => (
            <button
              key={a.value}
              type="button"
              onClick={() => {
                setHintAmount(a.value);
                if (error) setError(null);
              }}
              aria-pressed={hintAmount === a.value}
              className={`rounded-2xl border-2 px-2 py-3 text-center transition active:scale-[0.98] ${
                hintAmount === a.value
                  ? "border-sage-500 bg-sage-50 dark:bg-sage-950/60"
                  : "border-ink-200 hover:border-ink-300 dark:border-ink-700"
              }`}
            >
              <div className="text-base font-bold text-ink-800 dark:text-ink-100">{a.title}</div>
              <div className="mt-1 whitespace-pre-line text-xs leading-snug text-ink-500 dark:text-ink-400">{a.desc}</div>
            </button>
          ))}
        </div>
      </div>

      {accountName ? (
        <div className="flex items-center justify-between gap-3 rounded-2xl bg-sage-50 px-4 py-3 dark:bg-sage-950/50">
          <div className="min-w-0">
            <p className="text-xs font-semibold text-sage-700 dark:text-sage-300">이 계정으로 기록돼요</p>
            <p className="truncate text-lg font-bold text-ink-800 dark:text-ink-100">{accountName}</p>
          </div>
          <a href="/me" className="shrink-0 rounded-full px-3 py-1.5 text-sm font-semibold text-sage-700 hover:bg-sage-100 dark:text-sage-300 dark:hover:bg-sage-900">
            내 프로필
          </a>
        </div>
      ) : (
        <GuestNameNote user={user} />
      )}

      {error && <p className="whitespace-pre-line text-sm text-clay-500">{error}</p>}

      <button
        type="button"
        onClick={handleStart}
        disabled={loading}
        aria-disabled={missing}
        aria-busy={loading}
        className="h-16 rounded-2xl bg-sage-600 text-xl font-bold text-white shadow-sm transition hover:bg-sage-500 active:scale-[0.99] disabled:opacity-60 aria-disabled:opacity-60"
      >
        {loading ? "퍼즐 만드는 중..." : "게임 시작"}
      </button>
    </div>
  );
}
