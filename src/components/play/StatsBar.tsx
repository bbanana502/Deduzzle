"use client";

import { useEffect, useState } from "react";
import { useGameStore } from "@/store/gameStore";
import { HINT_LEVEL_LABEL } from "@/lib/entry";
import { calculateScore, fmtScore, scoreRules } from "@/lib/puzzle/score";

function formatElapsed(ms: number) {
  const total = Math.max(0, Math.floor(ms / 1000));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col items-center gap-0.5">
      <span className="text-[11px] font-medium text-ink-400 sm:text-xs">{label}</span>
      <span className="font-mono text-base font-semibold sm:text-lg tabular-nums text-ink-700 dark:text-ink-200">{value}</span>
    </div>
  );
}

/** 스도쿠 앱처럼 위쪽에 모드 · 시도 · 힌트 · 시간 */
export function StatsBar({ extraHints }: { extraHints: number }) {
  const digitCount = useGameStore((s) => s.digitCount);
  const hintLevel = useGameStore((s) => s.hintLevel);
  const attempts = useGameStore((s) => s.attempts.length);
  const wrong = useGameStore((s) => s.attempts.filter((a) => !a.correct).length);
  const causeReveals = useGameStore((s) => s.attempts.filter((a) => a.cause).length);
  const startedAt = useGameStore((s) => s.startedAt);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  // 시간이 점수에 들어가므로 1초마다 다시 계산된다.
  // 오답이 정답에 얼마나 가까웠는지는 알려주지 않으므로(힌트가 되므로) 가장 큰 감점으로 보여주고, 정답을 맞히면 서버가 실제 값으로 계산한다
  const score = calculateScore({
    digitCount,
    timeMs: startedAt ? now - startedAt : 0,
    extraHintsUsed: extraHints,
    wrongGuesses: wrong,
    causeReveals,
    level: hintLevel,
  });
  return (
    <div className="flex flex-col gap-1.5 sm:gap-2">
      <div className="grid grid-cols-4 items-end">
        <Stat label={HINT_LEVEL_LABEL[hintLevel] ?? "힌트"} value={`${digitCount}자리`} />
        <Stat label="시도" value={String(attempts)} />
        <Stat label="현재 점수" value={fmtScore(score)} />
        <Stat label="시간" value={startedAt ? formatElapsed(now - startedAt) : "00:00"} />
      </div>
    </div>
  );
}

/** 점수 기준: 컨트롤 패널 맨 아래에 둔다 */
export function ScoreRules() {
  const digitCount = useGameStore((s) => s.digitCount);
  const hintLevel = useGameStore((s) => s.hintLevel);
  const rules = scoreRules(digitCount, hintLevel);
  const ratio = rules.ratio < 1 ? ` (${HINT_LEVEL_LABEL[hintLevel]} ${Math.round(rules.ratio * 100)}%)` : "";
  const minutes = rules.parSeconds / 60;
  return (
    <>
      {/* 모바일은 한 줄 요약, 넓은 화면은 풀어서 */}
      <p className="text-center text-[11px] text-ink-500 sm:hidden dark:text-ink-400">
        기본 {rules.base}{ratio} × 시간 · 오답 <b className="text-clay-500">−{rules.wrongMinPct}~{rules.wrongPct}%</b> · 힌트{" "}
        <b className="text-clay-500">−{rules.hintPct}%</b> · 원인 <b className="text-clay-500">−{rules.causePct}%</b>
      </p>
      <p className="hidden rounded-xl bg-ink-50 px-3 py-2 text-center text-xs leading-relaxed text-ink-500 sm:block dark:bg-ink-800/60 dark:text-ink-400">
        기본 <b className="text-ink-700 dark:text-ink-200">{rules.base}점</b>{ratio} × 시간 배율(빠를수록 최대 1.5배, {minutes}분이면
        1배) · 틀린 제출 <b className="text-clay-500">−{rules.wrongMinPct}~{rules.wrongPct}%</b>(정답에 가까울수록 덜, 정답을 맞히면 반영) · 추가 힌트{" "}
        <b className="text-clay-500">−{rules.hintPct}%</b> · 원인 보기 <b className="text-clay-500">−{rules.causePct}%</b>
      </p>
    </>
  );
}
