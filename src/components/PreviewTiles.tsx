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
        <span key={i} className="block" style={{ "--d": started ? `${i * 0.12}s` : `${0.3 + i * 0.07}s` } as React.CSSProperties}>
          <FlipTile tile={t} delayMs={i * 120} />
        </span>
      ))}
    </div>
  );
}

const HALF_MS = 300; // 뒤집기 절반(옆면이 보이는 순간)까지 걸리는 시간 — CSS tile-turn 0.6s의 절반

/** 한 칸: 내용이 바뀌면 그 자리에서 카드처럼 돌아가고, 옆면이 된 순간 새 숫자로 바뀐다 */
function FlipTile({ tile, delayMs }: { tile: Tile; delayMs: number }) {
  const [shown, setShown] = useState(tile);
  const [turn, setTurn] = useState(0);
  const changed = tile.d !== shown.d || tile.tone !== shown.tone;

  useEffect(() => {
    if (!changed) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setTurn((n) => n + 1);
    const id = setTimeout(() => setShown(tile), delayMs + HALF_MS);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tile.d, tile.tone]);

  return (
    <span
      // turn이 바뀔 때만 애니메이션을 다시 시작 (보이는 숫자는 그대로라 새로 튀어나오지 않음)
      key={turn}
      className={`${turn ? "tile-turn" : "pop"} flex h-10 w-9 items-center justify-center rounded-lg font-mono text-lg font-bold sm:h-14 sm:w-12 sm:rounded-xl sm:text-2xl ${TONE[shown.tone]}`}
      style={turn ? ({ "--d": `${delayMs}ms` } as React.CSSProperties) : undefined}
    >
      {shown.d}
    </span>
  );
}
