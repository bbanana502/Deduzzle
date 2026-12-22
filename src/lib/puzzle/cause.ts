import { evaluateHint } from "./evaluate";
import { evaluateAsk, type AskQuery } from "./ask";
import type { Digits, HintSpec } from "./types";

/** 게임에 저장된 힌트: 일반 힌트 또는 "조건 질문" 결과 */
export type StoredHint = HintSpec | { kind: "asked"; text: string; query: AskQuery; truth: boolean };

/**
 * 오답 원인: 지금까지 받은 힌트 중 이 답이 어긋나는 첫 번째 힌트.
 * 받은 힌트는 모두 정답에 맞으므로, 정답이 아닌 답은 보통 적어도 하나와 어긋난다.
 * 다 맞는데도 오답이면(아직 받지 않은 조건 때문) null.
 */
export function findCause(hints: StoredHint[], guess: Digits): { index: number; text: string } | null {
  for (let i = 0; i < hints.length; i++) {
    const h = hints[i];
    const ok = h.kind === "asked" ? evaluateAsk(h.query, guess) === h.truth : evaluateHint(h, guess);
    if (!ok) return { index: i, text: h.text };
  }
  return null;
}

/** 화면에 보여줄 원인 문장 */
export function causeText(hints: StoredHint[], guess: Digits): string {
  const c = findCause(hints, guess);
  return c ? `${c.index + 1}번 힌트와 안 맞아요 — ${c.text}` : "받은 힌트와는 다 맞아요. 아직 모르는 조건 때문이에요.";
}
