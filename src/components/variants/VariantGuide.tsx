"use client";

import { useEffect, useRef, useState } from "react";
import type { GuideStep } from "@/lib/variants/meta";
import { GUIDE_SCENES, type GuideSceneKind } from "../guide/GuideScenes";
import { Icon } from "../icons/Icon";

const seenKey = (kind: string) => `deduzzle:guide:${kind}`;
export function guideSeen(kind: string) {
  try {
    return localStorage.getItem(seenKey(kind)) === "1";
  } catch {
    return true;
  }
}
export function markGuideSeen(kind: string) {
  try {
    localStorage.setItem(seenKey(kind), "1");
  } catch {}
}

/** 한 장면 길이: 움직임이 끝나고 잠깐 멈춘 뒤 처음부터 다시 */
const SCENE_MS = 5200;

function useReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const m = window.matchMedia("(prefers-reduced-motion: reduce)");
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setReduced(m.matches);
    const on = () => setReduced(m.matches);
    m.addEventListener("change", on);
    return () => m.removeEventListener("change", on);
  }, []);
  return reduced;
}

/**
 * 처음 하는 사람용 안내: 글 대신 움직이는 그림(영상처럼 반복 재생) + 한 줄 설명.
 * 처음 들어오면 자동으로 열리고, [어떻게 하나요?]로 다시 볼 수 있다.
 */
export function VariantGuide({ meta, open, onClose }: { meta: { kind: GuideSceneKind; title: string; guide: GuideStep[] }; open: boolean; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [step, setStep] = useState(0);
  // 장면을 처음부터 다시 그리기 위한 키 (반복 재생·다시 보기)
  const [take, setTake] = useState(0);
  const [paused, setPaused] = useState(false);
  const reduced = useReducedMotion();
  const scenes = GUIDE_SCENES[meta.kind];

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) {
      setStep(0);
      setPaused(false);
      d.showModal();
    }
    if (!open && d.open) d.close();
  }, [open]);

  // 영상처럼 계속 반복 (멈춤·동작 줄이기 설정이면 멈춘다)
  useEffect(() => {
    if (!open || paused || reduced) return;
    const id = setInterval(() => setTake((t) => t + 1), SCENE_MS);
    return () => clearInterval(id);
  }, [open, paused, reduced, step]);

  const go = (n: number) => {
    setStep(n);
    setTake((t) => t + 1);
  };
  const close = () => {
    markGuideSeen(meta.kind);
    onClose();
  };
  const s = meta.guide[step];
  const Scene = scenes[step];
  const last = step === meta.guide.length - 1;

  return (
    <dialog
      ref={ref}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      aria-label={`${meta.title} 하는 법`}
      className="m-auto w-[min(92vw,440px)] rounded-3xl bg-paper p-0 text-ink-800 shadow-2xl backdrop:bg-ink-900/50 backdrop:backdrop-blur-sm dark:bg-ink-900 dark:text-ink-100"
    >
      <div className="flex flex-col gap-4 p-5 sm:p-6">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-sage-700 dark:text-sage-300">{meta.title} 하는 법</span>
          <button type="button" onClick={close} aria-label="닫기" className="rounded-full p-1.5 text-ink-400 hover:bg-ink-100 dark:hover:bg-ink-800">
            <Icon name="close" className="h-4 w-4" />
          </button>
        </div>

        {/* 영상처럼: 장면 + 진행 막대 + 다시 보기/멈춤 */}
        <div className="relative">
          <div key={`${step}-${take}`}>{Scene && <Scene />}</div>
          <div className="absolute inset-x-3 bottom-2 h-1 overflow-hidden rounded-full bg-ink-200/70 dark:bg-ink-800">
            {!reduced && !paused && <span key={`${step}-${take}`} className="guide-progress block h-full rounded-full bg-sage-500" style={{ animationDuration: `${SCENE_MS}ms` }} />}
          </div>
          <div className="absolute right-2 top-2 flex gap-1">
            <button
              type="button"
              onClick={() => setTake((t) => t + 1)}
              aria-label="처음부터 다시 보기"
              className="flex h-8 w-8 items-center justify-center rounded-full bg-paper/90 text-ink-500 shadow-sm ring-1 ring-ink-200 hover:text-ink-800 dark:bg-ink-900/90 dark:ring-ink-700"
            >
              <svg viewBox="0 0 24 24" className="h-4 w-4 fill-none stroke-current stroke-2 [stroke-linecap:round] [stroke-linejoin:round]">
                <path d="M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5" />
              </svg>
            </button>
            {!reduced && (
              <button
                type="button"
                onClick={() => setPaused((p) => !p)}
                aria-label={paused ? "반복 재생" : "반복 멈춤"}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-paper/90 text-ink-500 shadow-sm ring-1 ring-ink-200 hover:text-ink-800 dark:bg-ink-900/90 dark:ring-ink-700"
              >
                <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current">
                  {paused ? <path d="M7 5v14l12-7Z" /> : <path d="M7 5h4v14H7zM13 5h4v14h-4z" />}
                </svg>
              </button>
            )}
          </div>
        </div>

        <div key={step} className="fade-up flex flex-col gap-1">
          <h2 className="text-xl font-bold text-ink-900 dark:text-ink-50">
            <span className="mr-1.5 text-sage-600 dark:text-sage-400">{step + 1}.</span>
            {s.title}
          </h2>
          <p className="text-[15px] text-ink-600 dark:text-ink-300">{s.caption}</p>
        </div>

        <div className="flex items-center gap-1.5" aria-hidden>
          {meta.guide.map((_, i) => (
            <button key={i} type="button" tabIndex={-1} onClick={() => go(i)} className={`h-1.5 rounded-full transition-all duration-300 ${i === step ? "w-6 bg-sage-600" : "w-1.5 bg-ink-200 dark:bg-ink-700"}`} />
          ))}
        </div>
        <div className="flex gap-2">
          {step > 0 && (
            <button type="button" onClick={() => go(step - 1)} className="h-12 rounded-2xl px-5 font-semibold text-ink-600 ring-1 ring-ink-200 hover:bg-ink-50 dark:text-ink-300 dark:ring-ink-700 dark:hover:bg-ink-800">
              이전
            </button>
          )}
          <button type="button" onClick={() => (last ? close() : go(step + 1))} className="h-12 flex-1 rounded-2xl bg-sage-600 font-bold text-white transition hover:bg-sage-500">
            {last ? "시작해 볼게요" : "다음"}
          </button>
        </div>
      </div>
    </dialog>
  );
}
