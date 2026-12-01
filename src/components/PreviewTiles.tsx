"use client";

import { useEffect, useState } from "react";

type Tone = "exact" | "present" | "absent" | "unknown";
type Tile = { d: string; tone: Tone };

const U: Tile = { d: "?", tone: "unknown" };
const E = (d: string): Tile => ({ d, tone: "exact" });
const P = (d: string): Tile => ({ d, tone: "present" });

const A = (d: string): Tile => ({ d, tone: "absent" });

// 정답 1 0 0 7 3 1 을 실제로 찍어 보며 좁혀 가는 과정 (게임의 Easy 피드백 규칙 그대로), 그리고 반복
const STEPS: Tile[][] = [
  [U, U, U, U, U, U],
  [P("3"), A("5"), P("1"), A("9"), P("0"), A("2")],
  [E("1"), E("0"), P("3"), A("4"), P("7"), A("6")],
  [E("1"), E("0"), P("7"), P("0"), E("3"), A("8")],
  [E("1"), E("0"), E("0"), E("7"), E("3"), E("1")],
];
const HOLD = [2400, 3000, 3000, 3000, 4200]; // 각 단계를 보여주는 시간(ms)
const TONE: Record<Tone, string> = {
  exact: "bg-sage-600 text-white",
  present: "bg-mustard-400 text-white",
  absent: "bg-ink-200 text-ink-500 dark:bg-ink-700 dark:text-ink-300",
  unknown: "bg-paper text-ink-400 ring-1 ring-ink-200 dark:bg-ink-900 dark:ring-ink-700",
};

/** 첫 화면 맛보기 타일: 단계가 바뀔 때 달라진 칸만 카드처럼 뒤집힌다 */
export function PreviewTiles() {
  const [step, setStep] = useState(1); // 서버 렌더와 같은 첫 모습
  const [started, setStarted] = useState(false);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // 스플래시가 걷히고 등장 모션이 끝난 뒤부터 돌린다
    const first = document.documentElement.dataset.splash === "seen" ? 1800 : 3600;
    let cur = 1;
    let id = setTimeout(function tick() {
      cur = (cur + 1) % STEPS.length;
      setStarted(true);
      setStep(cur);
      id = setTimeout(tick, HOLD[cur]);
    }, first);
    return () => clearTimeout(id);
  }, []);

  const solved = step === STEPS.length - 1;

  return (
    <div className={`flex gap-1.5 sm:gap-2 [perspective:600px] ${solved ? "preview-solved" : ""}`} aria-hidden>
      {STEPS[step].map((t, i) => (
        <span
          // 내용이 바뀐 칸만 key가 바뀌어 다시 마운트 → 뒤집기 애니메이션
          key={`${i}-${t.d}-${t.tone}`}
          className={`${started ? "tile-flip" : "pop"} flex h-10 w-9 items-center justify-center rounded-lg font-mono text-lg sm:rounded-xl font-bold sm:h-14 sm:w-12 sm:text-2xl ${TONE[t.tone]}`}
          style={{ "--d": started ? `${i * 0.14}s` : `${0.3 + i * 0.07}s` } as React.CSSProperties}
        >
          {t.d}
        </span>
      ))}
    </div>
  );
}
