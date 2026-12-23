"use client";

import type { CSSProperties, ReactNode } from "react";
import { COLORS } from "@/lib/variants/colors";

/**
 * 온보딩 장면: 글 대신 실제 게임 화면을 닮은 그림이 차례로 움직인다 (GuideDialog가 몇 초마다 처음부터 다시 재생).
 * 모든 타이밍은 --d(지연) 하나로 맞춘다. 동작을 줄이는 설정이면 마지막 장면만 보인다.
 */
const d = (s: number) => ({ "--d": `${s}s` }) as CSSProperties;

function Frame({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div aria-hidden className={`relative flex h-72 flex-col items-center justify-center gap-3 overflow-hidden rounded-2xl bg-ink-50 px-4 pb-5 pt-10 ring-1 ring-ink-100 dark:bg-ink-950 dark:ring-ink-800 ${className}`}>
      {children}
    </div>
  );
}

/** 누르는 순간: 대상 위에 퍼지는 고리 */
function Tap({ at }: { at: number }) {
  return <span className="g-tap absolute inset-0 rounded-[inherit] bg-sage-400/15" style={d(at)} />;
}

/** 힌트 카드 (used: 그 시각에 눌러서 다 쓴 힌트로 지움) */
function Hint({ text, at, used }: { text: string; at: number; used?: number }) {
  return (
    <div className="g-rise relative w-full max-w-xs rounded-xl bg-paper px-3 py-1.5 text-[13px] font-medium text-ink-700 shadow-sm ring-1 ring-ink-100 dark:bg-ink-900 dark:text-ink-200 dark:ring-ink-800" style={d(at)}>
      {used !== undefined ? (
        <>
          <span className="g-strike relative inline-block text-ink-400" style={d(used + 0.1)}>
            <span className="g-dim text-ink-700 dark:text-ink-200" style={d(used + 0.15)}>{text}</span>
          </span>
          <Tap at={used} />
        </>
      ) : (
        text
      )}
    </div>
  );
}

/** 숫자·글자 칸: 처음엔 ?(또는 빈칸), at에 값이 튀어나온다 */
function Cell({ value, at, label, placeholder = "", wide = false, glow }: { value?: ReactNode; at?: number; label?: string; placeholder?: string; wide?: boolean; glow?: number }) {
  return (
    <div className="flex flex-col items-center gap-1">
      {label && <span className="text-[11px] font-bold text-ink-400">{label}</span>}
      <span className={`relative flex h-12 items-center justify-center rounded-xl bg-paper text-2xl font-bold text-ink-800 ring-2 ring-ink-200 dark:bg-ink-900 dark:text-ink-100 dark:ring-ink-700 ${wide ? "w-14" : "w-11"} ${glow !== undefined ? "g-glow" : ""}`} style={glow !== undefined ? d(glow) : undefined}>
        {placeholder && at !== undefined && <span className="g-out absolute text-ink-300 dark:text-ink-600" style={d(at - 0.05)}>{placeholder}</span>}
        {placeholder && at === undefined && <span className="text-ink-300 dark:text-ink-600">{placeholder}</span>}
        {value !== undefined && at !== undefined && <span className="g-in" style={d(at)}>{value}</span>}
      </span>
    </div>
  );
}

/** [정답 제출] 누름 → 정답 배지 */
function Submit({ at, label = "정답 제출", result = "정답!" }: { at: number; label?: string; result?: string }) {
  return (
    <div className="relative flex w-full max-w-xs items-center justify-center">
      <span className="relative flex h-10 w-full items-center justify-center rounded-xl bg-sage-600 text-sm font-bold text-white">
        {label}
        <Tap at={at} />
      </span>
      <span className="g-in absolute -top-3 right-2 rounded-full bg-mustard-300 px-2.5 py-0.5 text-xs font-bold text-mustard-900 shadow-sm" style={d(at + 0.5)}>
        {result}
      </span>
    </div>
  );
}

function Marble({ color, at, size = "h-9 w-9" }: { color: number; at?: number; size?: string }) {
  return <span className={`${at !== undefined ? "g-in" : ""} block rounded-full shadow-[inset_0_-3px_0_rgb(0_0_0/0.15)] ${size}`} style={{ background: COLORS[color].hex, ...(at !== undefined ? d(at) : {}) }} />;
}
function Slot({ children, n, glow }: { children?: ReactNode; n?: number; glow?: number }) {
  return (
    <div className="flex flex-col items-center gap-1">
      <span className={`flex h-11 w-11 items-center justify-center rounded-full border-2 border-dashed border-ink-300 dark:border-ink-600 ${glow !== undefined ? "g-glow" : ""}`} style={glow !== undefined ? d(glow) : undefined}>
        {children}
      </span>
      {n !== undefined && <span className="text-[11px] font-bold text-ink-400">{n}</span>}
    </div>
  );
}

/* ---------------- 숫자 추리 ---------------- */
const numberScenes = [
  () => (
    <Frame>
      <Hint text="일의 자리(d) 숫자는 8 이상이다." at={0.2} used={2.2} />
      <Hint text="숫자 2는 천의 자리(a)에만 나온다." at={0.6} used={3} />
      <Hint text="이 숫자 전체는 6의 배수이다." at={1} />
      <p className="g-rise text-[11px] font-semibold text-ink-400" style={d(1.4)}>
        다 쓴 힌트는 눌러서 지워요
      </p>
    </Frame>
  ),
  () => (
    <Frame>
      <div className="flex gap-2">
        {["a", "b", "c", "d"].map((l, i) => (
          <div key={l} className="flex flex-col items-center gap-1">
            <span className="text-[11px] font-bold text-ink-400">{l}</span>
            <span className="grid h-12 w-12 grid-cols-3 place-items-center rounded-xl bg-paper p-1 text-[10px] font-bold text-sage-700 ring-2 ring-ink-200 dark:bg-ink-900 dark:text-sage-300 dark:ring-ink-700">
              {(i === 0 ? ["2"] : i === 3 ? ["8", "9"] : i === 1 ? ["4", "6"] : ["1", "7", "8"]).map((x, j) => (
                <span key={x} className="g-in" style={d(0.4 + i * 0.35 + j * 0.15)}>
                  {x}
                </span>
              ))}
            </span>
          </div>
        ))}
      </div>
      <div className="g-rise w-full max-w-xs rounded-xl bg-paper px-3 py-2 font-mono text-[13px] text-ink-600 ring-1 ring-ink-100 dark:bg-ink-900 dark:text-ink-300 dark:ring-ink-800" style={d(2.2)}>
        a + b = 8 이니까 b는 6
      </div>
    </Frame>
  ),
  () => (
    <Frame className="gap-4">
      <div className="flex gap-2">
        {[2, 6, 8, 8].map((n, i) => (
          <Cell key={i} label={"abcd"[i]} value={n} at={0.3 + i * 0.35} />
        ))}
      </div>
      <Submit at={2.1} />
    </Frame>
  ),
];

/* ---------------- 기호 연산 ---------------- */
const arithScenes = [
  () => (
    <Frame className="gap-5">
      <div className="flex gap-3">
        {[3, 6, 2].map((n, i) => (
          <Cell key={i} label={"가나다"[i]} placeholder="?" value={n} at={1 + i * 0.6} />
        ))}
      </div>
      <p className="g-rise text-xs font-semibold text-ink-500" style={d(0.3)}>
        0~9 중 서로 다른 숫자
      </p>
    </Frame>
  ),
  () => (
    <Frame>
      <div className="flex gap-2">
        {[3, 6, 2].map((n, i) => (
          <Cell key={i} label={"가나다"[i]} placeholder="?" value={n} at={3 + i * 0.3} />
        ))}
      </div>
      <Hint text="가 + 나 = 9" at={0.2} used={2.2} />
      <Hint text="가 × 다 = 6" at={0.8} used={2.5} />
      <Hint text="나 > 다" at={1.4} />
    </Frame>
  ),
  () => (
    <Frame className="gap-4">
      <div className="flex gap-2">
        {[3, 6, 2].map((n, i) => (
          <Cell key={i} label={"가나다"[i]} value={n} at={0.3 + i * 0.35} />
        ))}
      </div>
      <Submit at={1.8} />
    </Frame>
  ),
];

/* ---------------- 색 순서 (빨강 0 · 노랑 2 · 초록 3 · 파랑 4) ---------------- */
const answer = [0, 3, 2, 4];
const colorsScenes = [
  () => (
    <Frame className="gap-5">
      <div className="flex gap-2.5">
        {[0, 1, 2, 3, 4].map((c, i) => (
          <Marble key={c} color={c} at={0.2 + i * 0.15} size="h-7 w-7" />
        ))}
      </div>
      <div className="flex gap-2">
        {[1, 2, 3, 4].map((n, i) => (
          <div key={n} className="g-rise" style={d(1.2 + i * 0.12)}>
            <Slot n={n} />
          </div>
        ))}
      </div>
      <p className="g-rise text-xs font-semibold text-ink-500" style={d(1.9)}>
        왼쪽이 1번째 · 쓰지 않는 색도 있어요
      </p>
    </Frame>
  ),
  () => (
    <Frame>
      <Hint text="빨강은 파랑보다 왼쪽에 있다" at={0.2} />
      <Hint text="초록과 노랑은 붙어 있다" at={1.8} />
      <div className="mt-1 flex gap-2">
        <Slot glow={0.9}>
          <Marble color={0} at={0.9} />
        </Slot>
        <Slot glow={2.5}>
          <Marble color={3} at={2.5} />
        </Slot>
        <Slot glow={2.7}>
          <Marble color={2} at={2.7} />
        </Slot>
        <Slot glow={1.2}>
          <Marble color={4} at={1.2} />
        </Slot>
      </div>
    </Frame>
  ),
  () => (
    <Frame>
      <div className="flex gap-2">
        {answer.map((c, i) => (
          <Slot key={i}>
            <Marble color={c} at={0.7 + i * 0.6} />
          </Slot>
        ))}
      </div>
      <div className="flex gap-2.5">
        {[0, 1, 2, 3, 4].map((c) => {
          const at = answer.indexOf(c);
          return (
            <span key={c} className="relative rounded-full">
              <Marble color={c} size="h-8 w-8" />
              {at >= 0 && <Tap at={0.5 + at * 0.6} />}
            </span>
          );
        })}
      </div>
      <Submit at={3.3} />
    </Frame>
  ),
];

/* ---------------- 논리 표 ---------------- */
function House({ label, at }: { label: string; at: number }) {
  return (
    <div className="g-in flex flex-col items-center gap-1" style={d(at)}>
      <svg viewBox="0 0 24 24" className="h-11 w-11 fill-sage-100 stroke-sage-600 stroke-[1.6] [stroke-linejoin:round] dark:fill-sage-950 dark:stroke-sage-400">
        <path d="M3 11 12 4l9 7v9H3Z" />
        <path d="M10 20v-5h4v5" />
      </svg>
      <span className="text-[11px] font-bold text-ink-500">{label}</span>
    </div>
  );
}
function Table({ rows }: { rows: { name: string; cells: { v: string; at: number; glow?: number }[] }[] }) {
  return (
    <div className="w-full max-w-xs overflow-hidden rounded-xl bg-paper text-[12px] ring-1 ring-ink-200 dark:bg-ink-900 dark:ring-ink-700">
      <div className="grid grid-cols-[3.5rem_repeat(3,1fr)] border-b border-ink-100 font-bold text-ink-400 dark:border-ink-800">
        <span />
        {["1번 집", "2번 집", "3번 집"].map((h) => (
          <span key={h} className="py-1.5 text-center">{h}</span>
        ))}
      </div>
      {rows.map((r) => (
        <div key={r.name} className="grid grid-cols-[3.5rem_repeat(3,1fr)] items-center border-b border-ink-100 last:border-b-0 dark:border-ink-800">
          <span className="pl-2 font-bold text-ink-500">{r.name}</span>
          {r.cells.map((c, i) => (
            <span key={i} className="flex h-9 items-center justify-center p-1">
              {c.v && (
                <span className={`g-in rounded-lg px-1.5 py-1 font-semibold text-ink-700 dark:text-ink-200 ${c.glow !== undefined ? "g-glow bg-sage-50 dark:bg-sage-950" : ""}`} style={d(c.glow ?? c.at)}>
                  {c.v}
                </span>
              )}
            </span>
          ))}
        </div>
      ))}
    </div>
  );
}
const logicScenes = [
  () => (
    <Frame className="gap-4">
      <div className="flex gap-5">
        {["1번 집", "2번 집", "3번 집"].map((l, i) => (
          <House key={l} label={l} at={0.2 + i * 0.3} />
        ))}
      </div>
      <div className="flex flex-wrap justify-center gap-1.5">
        {["아파트 층", "교실 자리", "회사 부서", "동아리"].map((t, i) => (
          <span key={t} className="g-rise rounded-full bg-paper px-2.5 py-1 text-[11px] font-semibold text-ink-500 ring-1 ring-ink-200 dark:bg-ink-900 dark:ring-ink-700" style={d(1.4 + i * 0.15)}>
            {t}
          </span>
        ))}
      </div>
    </Frame>
  ),
  () => (
    <Frame>
      <Table
        rows={[
          { name: "음료", cells: ["녹차", "커피", "우유"].map((v, i) => ({ v, at: 0.4 + i * 0.35 })) },
          { name: "신발", cells: ["샌들", "구두", "운동화"].map((v, i) => ({ v, at: 1.6 + i * 0.35 })) },
        ]}
      />
      <p className="g-rise text-xs font-semibold text-ink-500" style={d(2.8)}>
        한 사람에 하나씩, 겹치지 않아요
      </p>
    </Frame>
  ),
  () => (
    <Frame>
      <Hint text="커피를 마시는 사람은 구두를 신었다" at={0.2} used={2.4} />
      <Table
        rows={[
          { name: "음료", cells: [{ v: "", at: 0 }, { v: "커피", at: 1, glow: 1 }, { v: "", at: 0 }] },
          { name: "신발", cells: [{ v: "", at: 0 }, { v: "구두", at: 1.5, glow: 1.5 }, { v: "", at: 0 }] },
        ]}
      />
    </Frame>
  ),
];

/* ---------------- 한글 단어 ---------------- */
function Jamo({ steps }: { steps: { v: string; at: number }[] }) {
  return (
    <span className="relative flex h-14 w-14 items-center justify-center rounded-xl bg-paper text-3xl font-bold text-ink-800 ring-2 ring-ink-200 dark:bg-ink-900 dark:text-ink-100 dark:ring-ink-700">
      {steps.map((s, i) => (
        <span key={i} className="absolute">
          <span className="g-in block" style={d(s.at)}>
            <span className={i < steps.length - 1 ? "g-out block" : "block"} style={i < steps.length - 1 ? d(steps[i + 1].at - 0.05) : undefined}>
              {s.v}
            </span>
          </span>
        </span>
      ))}
    </span>
  );
}
const wordScenes = [
  () => (
    <Frame className="gap-4">
      <span className="g-in rounded-full bg-mustard-100 px-3 py-1 text-xs font-bold text-mustard-800 dark:bg-mustard-950 dark:text-mustard-200" style={d(0.2)}>
        주제: 동물 · 2글자
      </span>
      <div className="flex gap-2">
        <Jamo steps={[{ v: "?", at: 0.6 }]} />
        <Jamo steps={[{ v: "?", at: 0.8 }]} />
      </div>
    </Frame>
  ),
  () => (
    <Frame>
      <Hint text="첫 글자: 첫소리 ㄱ · 모음 ㅗ" at={0.2} />
      <Hint text="둘째 글자: 첫소리 ㄹ · 모음 ㅐ" at={1.8} />
      <div className="mt-1 flex gap-2">
        <Jamo steps={[{ v: "ㄱ", at: 0.8 }, { v: "고", at: 1.3 }]} />
        <Jamo steps={[{ v: "ㄹ", at: 2.4 }, { v: "래", at: 2.9 }]} />
      </div>
    </Frame>
  ),
  () => (
    <Frame className="gap-4">
      <div className="flex h-12 w-full max-w-xs items-center rounded-xl bg-paper px-4 text-xl font-bold text-ink-800 ring-2 ring-sage-400 dark:bg-ink-900 dark:text-ink-100">
        <span className="g-in" style={d(0.4)}>고</span>
        <span className="g-in" style={d(0.8)}>래</span>
      </div>
      <Submit at={1.6} />
      <p className="g-rise text-[11px] font-semibold text-ink-400" style={d(2.6)}>
        힌트엔 맞지만 다른 낱말이면 감점 없이 다시
      </p>
    </Frame>
  ),
];

export const GUIDE_SCENES = { number: numberScenes, arith: arithScenes, colors: colorsScenes, logic: logicScenes, word: wordScenes } as const;
export type GuideSceneKind = keyof typeof GUIDE_SCENES;
