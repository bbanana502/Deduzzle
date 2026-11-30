"use client";

import { useState } from "react";
import { useGameStore, type Difficulty } from "@/store/gameStore";
import { ensureSession } from "@/lib/supabase/ensureSession";
import { startGame } from "@/lib/api";
import { MIN_DIGITS, MAX_DIGITS } from "@/lib/puzzle/constants";

const DIGIT_OPTIONS = Array.from({ length: MAX_DIGITS - MIN_DIGITS + 1 }, (_, i) => MIN_DIGITS + i);

const MODES: { value: Difficulty; title: string; desc: string }[] = [
  { value: "easy", title: "이지", desc: "틀리면 칸마다 색으로 알려줘요" },
  { value: "hard", title: "하드", desc: "맞았는지만 알려줘요. 힌트로만 추리" },
];

export function SetupForm() {
  const [digitCount, setDigitCount] = useState(5);
  const [nickname, setNickname] = useState("");
  const [difficulty, setDifficulty] = useState<Difficulty>("hard");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const storeStart = useGameStore((s) => s.startGame);

  async function handleStart() {
    setLoading(true);
    setError(null);
    try {
      await ensureSession();
      // 힌트는 "유일한 정답에 꼭 필요한 최소 조합"만 받는다 (모자라면 서버가 알아서 채움)
      const res = await startGame({ digitCount, hintCount: 1, difficulty, nickname: nickname.trim() || undefined });
      storeStart({ gameId: res.gameId, digitCount: res.digitCount, difficulty: res.difficulty, hints: res.hints });
    } catch (e) {
      setError(e instanceof Error ? e.message : "게임을 시작하지 못했습니다.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-7 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8 dark:border-slate-800 dark:bg-slate-900">
      <div>
        <h2 className="mb-3 text-base font-bold text-slate-800 dark:text-slate-100">몇 자리로 할까요?</h2>
        <div className="grid grid-cols-6 gap-2">
          {DIGIT_OPTIONS.map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => setDigitCount(n)}
              aria-pressed={digitCount === n}
              className={`h-14 rounded-2xl font-mono text-2xl font-bold transition active:scale-95 ${
                digitCount === n
                  ? "bg-indigo-600 text-white shadow-sm"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300"
              }`}
            >
              {n}
            </button>
          ))}
        </div>
        <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
          자리가 많을수록 엮어야 할 힌트가 많아져요. 같은 숫자가 여러 번 나올 수도 있어요.
        </p>
      </div>

      <div>
        <h2 className="mb-3 text-base font-bold text-slate-800 dark:text-slate-100">모드</h2>
        <div className="grid grid-cols-2 gap-3">
          {MODES.map((m) => (
            <button
              key={m.value}
              type="button"
              onClick={() => setDifficulty(m.value)}
              aria-pressed={difficulty === m.value}
              className={`rounded-2xl border-2 p-4 text-left transition active:scale-[0.98] ${
                difficulty === m.value
                  ? "border-indigo-500 bg-indigo-50 dark:bg-indigo-950/60"
                  : "border-slate-200 hover:border-slate-300 dark:border-slate-700"
              }`}
            >
              <div className="text-lg font-bold text-slate-800 dark:text-slate-100">{m.title}</div>
              <div className="mt-1 text-sm leading-snug text-slate-500 dark:text-slate-400">{m.desc}</div>
            </button>
          ))}
        </div>
      </div>

      <div>
        <label htmlFor="nickname" className="mb-3 block text-base font-bold text-slate-800 dark:text-slate-100">
          닉네임 <span className="text-sm font-normal text-slate-400">(랭킹 표시용, 선택)</span>
        </label>
        <input
          id="nickname"
          value={nickname}
          onChange={(e) => setNickname(e.target.value)}
          maxLength={20}
          placeholder="익명"
          className="h-14 w-full rounded-2xl border-2 border-slate-200 px-4 text-lg focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950"
        />
      </div>

      {error && <p className="text-sm text-red-500">{error}</p>}

      <button
        type="button"
        onClick={handleStart}
        disabled={loading}
        className="h-16 rounded-2xl bg-indigo-600 text-xl font-bold text-white shadow-sm transition hover:bg-indigo-500 active:scale-[0.99] disabled:opacity-60"
      >
        {loading ? "퍼즐 만드는 중..." : "게임 시작"}
      </button>
    </div>
  );
}
