/**
 * 진행 중인 판의 보드 상태 (서버 games.board에 자동 저장되는 것).
 * 정답 제출·추가 힌트는 서버에 따로 기록되므로 여기에는 플레이어가 화면에서 바꾸는 것만 담는다.
 * 클라이언트(자동 저장)와 서버(검증) 양쪽에서 쓴다.
 */
export type BoardSnapshot = {
  guess: (number | null)[];
  selected: number;
  /** pencil[칸][숫자] === true 면 그 칸에 후보로 적어둔 숫자 */
  pencil: boolean[][];
  cellText: string[];
  freeNotes: string;
  checkedHints: number[];
  /** 저장 시점까지 푼 시간 (이어할 때 이만큼 빼고 다시 잰다) */
  elapsedMs: number;
};

export const MAX_FREE_NOTES = 4000;
export const MAX_CELL_TEXT = 6;
const MAX_HINT_INDEX = 200;
const MAX_ELAPSED_MS = 1000 * 60 * 60 * 24 * 30;

const isDigit = (v: unknown): v is number => Number.isInteger(v) && (v as number) >= 0 && (v as number) <= 9;

/** 저장 요청 본문을 검사해서 안전한 BoardSnapshot으로 만든다. 모양이 틀리면 null */
export function parseBoard(raw: unknown, digitCount: number): BoardSnapshot | null {
  if (!raw || typeof raw !== "object") return null;
  const b = raw as Record<string, unknown>;
  const n = digitCount;

  if (!Array.isArray(b.guess) || b.guess.length !== n || !b.guess.every((d) => d === null || isDigit(d))) return null;
  if (!Array.isArray(b.pencil) || b.pencil.length !== n) return null;
  if (!b.pencil.every((row) => Array.isArray(row) && row.length === 10 && row.every((x) => typeof x === "boolean"))) return null;
  if (!Array.isArray(b.cellText) || b.cellText.length !== n || !b.cellText.every((t) => typeof t === "string")) return null;
  if (typeof b.freeNotes !== "string") return null;
  if (!Array.isArray(b.checkedHints) || !b.checkedHints.every((i) => Number.isInteger(i) && i >= 0 && i < MAX_HINT_INDEX)) return null;

  const selected = Number.isInteger(b.selected) ? Math.min(n - 1, Math.max(0, b.selected as number)) : 0;
  const elapsed = Number(b.elapsedMs);

  return {
    guess: b.guess as (number | null)[],
    selected,
    pencil: b.pencil as boolean[][],
    cellText: (b.cellText as string[]).map((t) => t.slice(0, MAX_CELL_TEXT)),
    freeNotes: b.freeNotes.slice(0, MAX_FREE_NOTES),
    checkedHints: [...new Set(b.checkedHints as number[])].slice(0, MAX_HINT_INDEX),
    elapsedMs: Number.isFinite(elapsed) ? Math.min(MAX_ELAPSED_MS, Math.max(0, Math.round(elapsed))) : 0,
  };
}

/** 이어하기에 필요한 서버 데이터 (GET /api/games/active) */
export type ActiveGame = {
  gameId: string;
  digitCount: number;
  hintLevel: "few" | "normal" | "many";
  nickname: string;
  hints: string[];
  /** 처음 받은 힌트 수 (이후는 추가 힌트) */
  baseHintCount: number;
  /** 틀린 시도, 최신순 (cause: 이미 본 오답 원인) */
  attempts: { id: string; guess: number[]; cause?: string }[];
  /** 아직 한 번도 저장되지 않았으면 null */
  board: BoardSnapshot | null;
  /** 마지막 저장 시각 (저장 전이면 시작 시각) */
  savedAt: string;
  dailyDay?: string | null;
  challengeOf?: string | null;
  customId?: string | null;
};
