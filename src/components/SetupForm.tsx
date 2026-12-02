"use client";

import { useEffect, useRef, useState } from "react";
import { useAuthUser } from "@/lib/supabase/auth";
import { useGameStore, type Difficulty } from "@/store/gameStore";
import { ensureSession } from "@/lib/supabase/ensureSession";
import { startGame, type HintAmount } from "@/lib/api";
import { writeLastSetup } from "@/lib/entry";
import { MIN_DIGITS, MAX_DIGITS } from "@/lib/puzzle/constants";

const DIGIT_OPTIONS = Array.from({ length: MAX_DIGITS - MIN_DIGITS + 1 }, (_, i) => MIN_DIGITS + i);

const MODES: { value: Difficulty; title: string; desc: string }[] = [
  { value: "easy", title: "Easy", desc: "틀리면 칸마다 색으로 알려줘요" },
  { value: "hard", title: "Hard", desc: "맞았는지만 알려줘요.\n힌트로만 추리" },
];

const AMOUNTS: { value: HintAmount; title: string; desc: string }[] = [
  { value: "few", title: "적음", desc: "최소한의 힌트로\n끝까지 따져야 해요" },
  { value: "normal", title: "적당함", desc: "무난하게\n풀 수 있어요" },
  { value: "many", title: "많음", desc: "힌트가 넉넉해서\n쉽게 풀려요" },
];

/** accountName: 계정 이름을 정한 Google 사용자면 닉네임 입력 대신 그 이름을 쓴다 */
export function SetupForm({ accountName = null }: { accountName?: string | null }) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [hintAmount, setHintAmount] = useState<HintAmount | null>(null);
  const [digitCount, setDigitCount] = useState<number | null>(null);
  const [nickname, setNickname] = useState("");
  const [difficulty, setDifficulty] = useState<Difficulty | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const storeStart = useGameStore((s) => s.startGame);
  const user = useAuthUser();

  // Google로 로그인했으면 닉네임 칸을 Google 이름으로 채워둔다 (직접 고친 값은 덮어쓰지 않음)
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (user && !user.isAnonymous && user.name) setNickname((cur) => cur || user.name!.slice(0, 20));
  }, [user]);

  // "새 게임"으로 돌아왔을 때(스크롤이 내려가 있으면) 홈 위쪽이 아니라 이 설정 카드로 바로 이동
  useEffect(() => {
    if (window.scrollY > 80) rootRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, []);

  const trimmed = accountName ?? nickname.trim();
  // 자릿수·모드는 기본값 없이 직접 고르게 한다
  const missing = digitCount === null || difficulty === null || hintAmount === null || !trimmed;

  async function handleStart() {
    if (digitCount === null || difficulty === null || hintAmount === null) {
      setError(digitCount === null ? "몇 자리로 할지 골라주세요." : difficulty === null ? "모드를 골라주세요." : "힌트 양을 골라주세요.");
      return;
    }
    if (!trimmed) {
      setError("닉네임을 입력해 주세요.\n랭킹과 성적표에 표시돼요.");
      document.getElementById("nickname")?.focus();
      return;
    }
    setLoading(true);
    setError(null);
    try {
      await ensureSession();
      // 힌트는 최소 조합을 기본으로, 고른 양만큼 서버가 더 얹어 준다
      const res = await startGame({ digitCount, hintCount: 1, difficulty, nickname: trimmed, hintAmount });
      writeLastSetup({ digitCount, difficulty, hintAmount });
      storeStart({ gameId: res.gameId, digitCount: res.digitCount, difficulty: res.difficulty, hints: res.hints, nickname: trimmed });
    } catch (e) {
      setError(e instanceof Error ? e.message : "게임을 시작하지 못했습니다.");
    } finally {
      setLoading(false);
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
          자리가 많을수록 엮어야 할 힌트가 많아져요.
          <br />
          같은 숫자가 여러 번 나올 수도 있어요.
        </p>
      </div>

      <div>
        <h2 className="mb-3 text-base font-bold text-ink-800 dark:text-ink-100">모드</h2>
        <div className="grid grid-cols-2 gap-3">
          {MODES.map((m) => (
            <button
              key={m.value}
              type="button"
              onClick={() => {
                setDifficulty(m.value);
                if (error) setError(null);
              }}
              aria-pressed={difficulty === m.value}
              className={`rounded-2xl border-2 p-4 text-left transition active:scale-[0.98] ${
                difficulty === m.value
                  ? "border-sage-500 bg-sage-50 dark:bg-sage-950/60"
                  : "border-ink-200 hover:border-ink-300 dark:border-ink-700"
              }`}
            >
              <div className="text-lg font-bold text-ink-800 dark:text-ink-100">{m.title}</div>
              <div className="mt-1 whitespace-pre-line text-sm leading-snug text-ink-500 dark:text-ink-400">{m.desc}</div>
            </button>
          ))}
        </div>
      </div>

      <div>
        <h2 className="mb-1 text-base font-bold text-ink-800 dark:text-ink-100">힌트 양</h2>
        <p className="mb-3 text-sm text-ink-500 dark:text-ink-400">힌트가 적을수록 경우의 수를 많이 따져야 해서 어려워요.</p>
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
      <div>
        <label htmlFor="nickname" className="mb-3 block text-base font-bold text-ink-800 dark:text-ink-100">
          닉네임 <span className="text-clay-500">*</span>
          <span className="mt-0.5 block text-sm font-normal text-ink-400">랭킹과 성적표에 표시돼요</span>
        </label>
        <input
          id="nickname"
          value={nickname}
          onChange={(e) => {
            setNickname(e.target.value);
            if (error) setError(null);
          }}
          onKeyDown={(e) => e.key === "Enter" && handleStart()}
          maxLength={20}
          required
          aria-required
          placeholder="예: 추리왕"
          className={`h-14 w-full rounded-2xl border-2 px-4 ${error && !trimmed && digitCount !== null && difficulty !== null && hintAmount !== null ? "border-clay-400" : "border-ink-200"} text-lg focus:border-sage-500 focus:outline-none dark:border-ink-700 dark:bg-ink-950`}
        />
      </div>
      )}

      {error && <p className="whitespace-pre-line text-sm text-clay-500">{error}</p>}

      <button
        type="button"
        onClick={handleStart}
        disabled={loading}
        aria-disabled={missing}
        className="h-16 rounded-2xl bg-sage-600 text-xl font-bold text-white shadow-sm transition hover:bg-sage-500 active:scale-[0.99] disabled:opacity-60 aria-disabled:opacity-60"
      >
        {loading ? "퍼즐 만드는 중..." : "게임 시작"}
      </button>
    </div>
  );
}
