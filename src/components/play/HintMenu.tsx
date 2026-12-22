"use client";

import { Icon } from "@/components/icons/Icon";
import { useState } from "react";
import { useGameStore } from "@/store/gameStore";
import { askTemplate, normalizeAsk, randomAsk, slotOptions, type AskQuery, type Slot } from "@/lib/puzzle/ask";
import { scoreRules } from "@/lib/puzzle/score";

const PLACE = ["일", "십", "백", "천", "만", "십만", "백만", "천만"];

/**
 * 힌트 버튼을 누르면 열리는 메뉴. 두 가지 방법 모두 추가 힌트 1개로 감점된다.
 * 1) 랜덤 힌트: 남은 힌트 하나를 그대로 받는다
 * 2) 조건 질문: 무작위 조건 틀의 빈칸을 채워 묻고, 참/거짓을 힌트로 받는다
 */
export function HintMenu({
  loading,
  noMoreHints,
  onRandom,
  onAsk,
  onClose,
}: {
  loading: boolean;
  noMoreHints: boolean;
  onRandom: () => void;
  onAsk: (q: AskQuery) => void;
  onClose: () => void;
}) {
  const digitCount = useGameStore((s) => s.digitCount);
  const penalty = scoreRules(digitCount).hintPct;
  const [query, setQuery] = useState<AskQuery | null>(null);

  // 값을 바꾸면 나머지 빈칸도 고를 수 있는 값으로 맞춘다 (같은 자리 두 번, 항상 참인 조건 방지)
  const set = (key: Slot["key"], value: number) =>
    setQuery((q) => (q ? normalizeAsk({ ...q, [key]: value } as AskQuery, digitCount) : q));

  const select = (slot: Slot) => {
    const value = query ? (query as unknown as Record<string, number>)[slot.key] : 0;
    const options = slotOptions(query!, slot, digitCount).map((v) => ({
      v,
      label: slot.kind === "pos" ? `${PLACE[digitCount - 1 - v]}의 자리 (${"abcdefgh"[v]})` : String(v),
    }));
    return (
      <select
        key={slot.key}
        value={value}
        onChange={(e) => set(slot.key, Number(e.target.value))}
        aria-label={slot.kind === "pos" ? "자리 고르기" : "숫자 고르기"}
        className="mx-0.5 inline-block h-9 cursor-pointer rounded-lg border-2 border-sage-300 bg-paper px-1.5 font-semibold text-sage-700 focus:border-sage-500 focus:outline-none dark:border-sage-700 dark:bg-ink-900 dark:text-sage-200"
      >
        {options.map((o) => (
          <option key={o.v} value={o.v}>
            {o.label}
          </option>
        ))}
      </select>
    );
  };

  return (
    <div className="rise flex flex-col gap-3 rounded-2xl border-2 border-sage-200 bg-sage-50/70 p-3 dark:border-sage-800 dark:bg-sage-950/40">
      <div className="flex items-center justify-between">
        <span className="text-sm font-bold text-sage-800 dark:text-sage-200">
          추가 힌트 <span className="font-medium text-clay-500">−{penalty}%</span>
        </span>
        <button type="button" onClick={onClose} className="rounded-full px-2 py-1 text-xs font-medium text-ink-500 hover:bg-ink-100 dark:hover:bg-ink-800">
          닫기
        </button>
      </div>

      {query === null ? (
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={onRandom}
            disabled={loading || noMoreHints}
            className="flex flex-col items-start gap-0.5 rounded-xl bg-paper p-3 text-left shadow-sm ring-1 ring-ink-200 transition hover:ring-sage-400 disabled:opacity-50 dark:bg-ink-900 dark:ring-ink-700"
          >
            <span className="flex items-center gap-1.5 font-bold text-ink-800 dark:text-ink-100"><Icon name="dice" className="h-4 w-4 text-sage-600" />랜덤 힌트</span>
            <span className="text-xs text-ink-500">{noMoreHints ? "남은 힌트가 없어요" : "힌트 하나를 바로 받아요"}</span>
          </button>
          <button
            type="button"
            onClick={() => setQuery(randomAsk(digitCount))}
            disabled={loading}
            className="flex flex-col items-start gap-0.5 rounded-xl bg-paper p-3 text-left shadow-sm ring-1 ring-ink-200 transition hover:ring-sage-400 disabled:opacity-50 dark:bg-ink-900 dark:ring-ink-700"
          >
            <span className="flex items-center gap-1.5 font-bold text-ink-800 dark:text-ink-100"><Icon name="question" className="h-4 w-4 text-sage-600" />조건 질문</span>
            <span className="text-xs text-ink-500">빈칸을 채워 참/거짓을 물어요</span>
          </button>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          <p className="text-[15px] leading-[2.6rem] text-ink-800 dark:text-ink-100">
            {askTemplate(query.t).map((part, i) => (typeof part === "string" ? <span key={i}>{part}</span> : select(part)))}
          </p>
          <div className="grid grid-cols-[auto_1fr] gap-2">
            <button
              type="button"
              onClick={() => setQuery(randomAsk(digitCount, query.t))}
              disabled={loading}
              className="h-11 rounded-xl bg-paper px-3 text-sm font-semibold text-ink-600 ring-1 ring-ink-200 hover:bg-ink-50 disabled:opacity-50 dark:bg-ink-900 dark:text-ink-300 dark:ring-ink-700"
            >
              다른 조건
            </button>
            <button
              type="button"
              onClick={() => onAsk(query)}
              disabled={loading}
              className="h-11 rounded-xl bg-sage-600 text-sm font-bold text-white shadow-sm hover:bg-sage-500 disabled:opacity-50"
            >
              {loading ? "확인 중..." : "이 조건 물어보기"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
