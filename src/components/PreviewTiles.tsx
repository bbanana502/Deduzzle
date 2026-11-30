"use client";

import { useEffect, useState } from "react";

type Tone = "exact" | "present" | "unknown";
type Tile = { d: string; tone: Tone };

// 정답 7 3 6 8 3 을 추리해 가는 과정: 모름 → 첫 단서 → 좁히기 → 정답, 그리고 반복
const STEPS: Tile[][] = [
  [{ d: "?", tone: "unknown" }, { d: "?", tone: "unknown" }, { d: "?", tone: "unknown" }, { d: "?", tone: "unknown" }, { d: "?", tone: "unknown" }],
  [{ d: "7", tone: "exact" }, { d: "3", tone: "present" }, { d: "?", tone: "unknown" }, { d: "8", tone: "exact" }, { d: "?", tone: "unknown" }],
  [{ d: "7", tone: "exact" }, { d: "6", tone: "present" }, { d: "3", tone: "present" }, { d: "8", tone: "exact" }, { d: "3", tone: "exact" }],
  [{ d: "7", tone: "exact" }, { d: "3", tone: "exact" }, { d: "6", tone: "exact" }, { d: "8", tone: "exact" }, { d: "3", tone: "exact" }],
];
const HOLD = [1400, 1900, 1900, 2600]; // 각 단계를 보여주는 시간(ms)
const TONE: Record<Tone, string> = {
  exact: "bg-sage-600 text-white",
  present: "bg-mustard-400 text-white",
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
    <div className={`flex gap-2 [perspective:600px] ${solved ? "preview-solved" : ""}`} aria-hidden>
      {STEPS[step].map((t, i) => (
        <span
          // 내용이 바뀐 칸만 key가 바뀌어 다시 마운트 → 뒤집기 애니메이션
          key={`${i}-${t.d}-${t.tone}`}
          className={`${started ? "tile-flip" : "pop"} flex h-12 w-11 items-center justify-center rounded-xl font-mono text-xl font-bold sm:h-14 sm:w-12 sm:text-2xl ${TONE[t.tone]}`}
          style={{ "--d": started ? `${i * 0.07}s` : `${0.3 + i * 0.07}s` } as React.CSSProperties}
        >
          {t.d}
        </span>
      ))}
    </div>
  );
}
