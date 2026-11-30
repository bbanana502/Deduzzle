"use client";

import { useEffect, useState } from "react";
import { useGameStore } from "@/store/gameStore";

function formatElapsed(ms: number) {
  const total = Math.max(0, Math.floor(ms / 1000));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col items-center gap-0.5">
      <span className="text-[11px] font-medium text-slate-400 sm:text-xs">{label}</span>
      <span className="font-mono text-base font-semibold sm:text-lg tabular-nums text-slate-700 dark:text-slate-200">{value}</span>
    </div>
  );
}

/** 스도쿠 앱처럼 위쪽에 모드 · 시도 · 힌트 · 시간 */
export function StatsBar({ extraHints }: { extraHints: number }) {
  const digitCount = useGameStore((s) => s.digitCount);
  const difficulty = useGameStore((s) => s.difficulty);
  const attempts = useGameStore((s) => s.attempts.length);
  const startedAt = useGameStore((s) => s.startedAt);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  return (
    <div className="grid grid-cols-4 items-end">
      <Stat label={difficulty === "easy" ? "이지모드" : "하드모드"} value={`${digitCount}자리`} />
      <Stat label="시도" value={String(attempts)} />
      <Stat label="추가 힌트" value={String(extraHints)} />
      <Stat label="시간" value={startedAt ? formatElapsed(now - startedAt) : "00:00"} />
    </div>
  );
}
