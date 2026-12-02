"use client";

import { useState, useSyncExternalStore } from "react";

const KEY = "deduzzle:guide-seen";

const STEPS = [
  { n: 1, title: "힌트 읽기", desc: "모든 힌트는 참이에요. 쓴 힌트는 눌러서 체크해요." },
  { n: 2, title: "메모로 좁히기", desc: "칸에 후보 숫자를 적고, a·b로 식을 세워요." },
  { n: 3, title: "정답 제출", desc: "칸을 다 채우고 제출해요. 틀리면 점수가 조금 깎여요." },
];

/** 첫 판에만 화면 아래에 뜨는 3단계 안내 (닫으면 이 브라우저에선 다시 안 뜸) */
function seenBefore() {
  try {
    return !!localStorage.getItem(KEY);
  } catch {
    return true; // 저장소를 못 쓰는 환경이면 안내를 띄우지 않는다
  }
}
const noop = () => () => {};

export function FirstGameGuide() {
  // 서버 렌더에선 숨기고, 브라우저에서 처음일 때만 보인다
  const seen = useSyncExternalStore(noop, seenBefore, () => true);
  const [closed, setClosed] = useState(false);

  if (seen || closed) return null;

  const close = () => {
    setClosed(true);
    try {
      localStorage.setItem(KEY, "1");
    } catch {}
  };

  return (
    <div role="dialog" aria-label="처음 하는 분을 위한 안내" className="fixed inset-x-4 bottom-4 z-40 mx-auto max-w-md rounded-3xl border border-ink-200 bg-paper p-5 shadow-xl dark:border-ink-700 dark:bg-ink-900">
      <h2 className="mb-3 text-base font-bold text-ink-800 dark:text-ink-100">이렇게 풀어요</h2>
      <ol className="flex flex-col gap-2.5">
        {STEPS.map((s) => (
          <li key={s.n} className="flex gap-3">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-sage-600 text-xs font-bold text-white">{s.n}</span>
            <p className="text-sm text-ink-600 dark:text-ink-300">
              <b className="text-ink-800 dark:text-ink-100">{s.title}</b> · {s.desc}
            </p>
          </li>
        ))}
      </ol>
      <button type="button" onClick={close} className="mt-4 h-11 w-full rounded-2xl bg-sage-600 text-[15px] font-bold text-white transition hover:bg-sage-700 active:scale-[0.98]">
        알겠어요
      </button>
    </div>
  );
}
