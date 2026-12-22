"use client";

import { useEffect, useRef, useState } from "react";
import type { KindMeta } from "@/lib/variants/meta";
import { Icon } from "../icons/Icon";

const seenKey = (kind: string) => `deduzzle:guide:${kind}`;
export function guideSeen(kind: string) {
  try {
    return localStorage.getItem(seenKey(kind)) === "1";
  } catch {
    return true;
  }
}

/**
 * 처음 하는 사람용 안내: 이 퍼즐이 어떻게 이뤄지는지 단계별로 (예시 힌트 포함).
 * 처음 들어오면 자동으로 열리고, [어떻게 하나요?]로 다시 볼 수 있다.
 */
export function VariantGuide({ meta, open, onClose }: { meta: KindMeta; open: boolean; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [step, setStep] = useState(0);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) {
      setStep(0);
      d.showModal();
    }
    if (!open && d.open) d.close();
  }, [open]);

  const close = () => {
    try {
      localStorage.setItem(seenKey(meta.kind), "1");
    } catch {}
    onClose();
  };
  const s = meta.guide[step];
  const last = step === meta.guide.length - 1;

  return (
    <dialog
      ref={ref}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      className="m-auto w-[min(92vw,440px)] rounded-3xl bg-paper p-0 text-ink-800 shadow-2xl backdrop:bg-ink-900/50 backdrop:backdrop-blur-sm dark:bg-ink-900 dark:text-ink-100"
    >
      <div className="flex flex-col gap-5 p-6">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-sage-700 dark:text-sage-300">
            {meta.title} 하는 법 · {step + 1}/{meta.guide.length}
          </span>
          <button type="button" onClick={close} aria-label="닫기" className="rounded-full p-1.5 text-ink-400 hover:bg-ink-100 dark:hover:bg-ink-800">
            <Icon name="close" className="h-4 w-4" />
          </button>
        </div>
        <div key={step} className="fade-up flex min-h-52 flex-col gap-3">
          <h2 className="text-2xl font-bold text-ink-900 dark:text-ink-50">{s.title}</h2>
          <p className="text-[15px] leading-relaxed text-ink-600 dark:text-ink-300">{s.body}</p>
          {s.example && (
            <ul className="mt-1 flex flex-col gap-1.5">
              {s.example.map((e, i) => (
                <li key={e} className="fade-up rounded-xl bg-ink-50 px-3.5 py-2.5 font-medium text-ink-700 dark:bg-ink-800 dark:text-ink-200" style={{ "--d": `${120 + i * 90}ms` } as React.CSSProperties}>
                  {e}
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="flex items-center gap-1.5" aria-hidden>
          {meta.guide.map((_, i) => (
            <span key={i} className={`h-1.5 rounded-full transition-all duration-300 ${i === step ? "w-6 bg-sage-600" : "w-1.5 bg-ink-200 dark:bg-ink-700"}`} />
          ))}
        </div>
        <div className="flex gap-2">
          {step > 0 && (
            <button type="button" onClick={() => setStep((x) => x - 1)} className="h-12 rounded-2xl px-5 font-semibold text-ink-600 ring-1 ring-ink-200 hover:bg-ink-50 dark:text-ink-300 dark:ring-ink-700 dark:hover:bg-ink-800">
              이전
            </button>
          )}
          <button type="button" onClick={() => (last ? close() : setStep((x) => x + 1))} className="h-12 flex-1 rounded-2xl bg-sage-600 font-bold text-white transition hover:bg-sage-500">
            {last ? "시작해 볼게요" : "다음"}
          </button>
        </div>
      </div>
    </dialog>
  );
}
