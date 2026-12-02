export type Digits = number[];

/**
 * 힌트는 DB에 JSON으로 저장/복원 가능하도록 순수 데이터(spec)로 표현한다.
 * 실제 판정 로직은 evaluate.ts의 evaluateHint()가 담당한다.
 * 정답에는 같은 숫자가 여러 번 나올 수 있다 (맨 앞자리만 0 불가).
 */
export type HintSpec =
  // ── 자리 하나 ──
  | { kind: "range"; text: string; pos: number; lo: number; hi: number }
  | { kind: "parity"; text: string; pos: number; parity: "even" | "odd" }
  /** 나머지: 자리 숫자를 m으로 나눈 나머지가 r */
  | { kind: "posMod"; text: string; pos: number; m: number; r: number }
  // ── 두 자리 관계 ──
  | { kind: "compare"; text: string; bigger: number; smaller: number }
  | { kind: "equal"; text: string; posA: number; posB: number; equal: boolean }
  | { kind: "diff"; text: string; posA: number; posB: number; diff: number }
  | { kind: "product"; text: string; posA: number; posB: number; total: number }
  /** 가운데 자리 숫자가 두 자리 숫자 "사이"에 있음: d[low] < d[pos] < d[high] */
  | { kind: "between"; text: string; pos: number; low: number; high: number }
  // ── 여러 자리 ──
  | { kind: "sum"; text: string; positions: number[]; total: number }
  // ── 전체 숫자 ──
  | { kind: "multiple"; text: string; m: number }
  /** 나머지: 숫자 전체를 m으로 나눈 나머지가 r (r ≥ 1, 나누어떨어지면 multiple) */
  | { kind: "mod"; text: string; m: number; r: number }
  | { kind: "contains"; text: string; digit: number; included: boolean }
  | { kind: "digitCount"; text: string; digit: number; count: number }
  /** 위치 힌트: 숫자 digit은 positions 중에만 나오고, 적어도 한 번은 나온다 */
  | { kind: "digitPlaces"; text: string; digit: number; positions: number[] }
  | { kind: "duplicate"; text: string; has: boolean }
  | { kind: "distinctCount"; text: string; count: number }
  | { kind: "evenCount"; text: string; count: number }
  | { kind: "greaterCount"; text: string; threshold: number; count: number }
  | { kind: "increasingPairs"; text: string; count: number }
  /** @deprecated 중복 허용 이전 게임과의 호환용. 새로 생성하지 않는다. */
  | { kind: "positionParity"; text: string; digit: number; parity: "even" | "odd" };

export type HintKind = HintSpec["kind"];

export interface Attempt {
  guess: Digits;
  isCorrect: boolean;
  createdAt: string;
}

/** 자리별 피드백 (이지모드 + 정답 후 복기) */
export type CellFeedback = "exact" | "present" | "absent";

export interface AttemptReview {
  guess: Digits;
  feedback: CellFeedback[];
  isCorrect: boolean;
  createdAt: string;
}
