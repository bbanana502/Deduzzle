import { create } from "zustand";
import type { AttemptReview, CellFeedback } from "@/lib/puzzle/types";

export type Difficulty = "easy" | "hard";

export type ClientAttempt = {
  guess: number[];
  correct: boolean;
  /** 이지모드에서만 채워짐 — 자리별 정확/포함/불일치 피드백 */
  feedback?: CellFeedback[];
};

/** 스도쿠 연필 메모: pencil[position][digit] === true 면 그 칸에 후보로 적어둔 숫자 */
export type Pencil = boolean[][];

type Phase = "setup" | "playing" | "won";

const emptyPencil = (n: number): Pencil => Array.from({ length: n }, () => Array(10).fill(false));
const emptyGuess = (n: number): (number | null)[] => Array(n).fill(null);

const SAVE_KEY = "deduzzle:saved-game";

/** 저장 대상 필드 (서버의 게임은 그대로 남아 있으므로 같은 브라우저에서 이어서 풀 수 있다) */
const SAVED_FIELDS = [
  "gameId", "digitCount", "difficulty", "hints", "checkedHints", "attempts",
  "guess", "selected", "pencil", "freeNotes", "startedAt", "cellText", "baseHintCount",
] as const;
type SavedGame = Pick<GameState, (typeof SAVED_FIELDS)[number]> & { savedAt: number; elapsedMs: number };

/** 저장된 게임 요약 (시작 화면의 "이어하기" 카드용). 없거나 읽을 수 없으면 null */
export function readSavedGame(): SavedGame | null {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw) as SavedGame;
    return data.gameId ? data : null;
  } catch {
    return null;
  }
}

function clearSavedGame() {
  try {
    localStorage.removeItem(SAVE_KEY);
  } catch {
    /* 저장소를 못 쓰는 환경이면 무시 */
  }
}

interface GameState {
  phase: Phase;
  gameId: string | null;
  digitCount: number;
  difficulty: Difficulty;
  hints: string[];
  /** 플레이어가 "썼다"고 체크한 힌트 번호 */
  checkedHints: number[];
  attempts: ClientAttempt[];
  score: number | null;
  review: AttemptReview[] | null;

  // ── 보드 입력 ──
  guess: (number | null)[];
  selected: number;
  pencilMode: boolean;
  pencil: Pencil;
  freeNotes: string;
  /** 게임 시작 시각 (경과 시간 표시용) */
  startedAt: number;
  /** 칸별 문자 메모 (예: "=일", "A") */
  cellText: string[];
  /** 문자 메모 입력창 열림 */
  textMode: boolean;
  /** 처음 받은 힌트 개수 (이후는 추가 힌트) */
  baseHintCount: number;

  startGame: (payload: { gameId: string; digitCount: number; difficulty: Difficulty; hints: string[] }) => void;
  addHint: (text: string) => void;
  toggleHintChecked: (index: number) => void;
  addAttempt: (attempt: ClientAttempt) => void;
  win: (score: number, review: AttemptReview[]) => void;

  select: (pos: number) => void;
  moveSelection: (delta: number) => void;
  /** 숫자 키 입력: 메모 모드면 연필 메모 토글, 아니면 칸에 쓰고 다음 칸으로 */
  inputDigit: (digit: number) => void;
  erase: () => void;
  clearGuess: () => void;
  togglePencilMode: () => void;
  clearPencil: () => void;
  /** 선택한 칸의 숫자만 지운다 (숫자가 없으면 그 칸의 연필 메모를 지운다) */
  deleteDigit: () => void;
  toggleTextMode: () => void;
  setCellText: (pos: number, text: string) => void;
  setFreeNotes: (text: string) => void;
  /** 이 브라우저에 현재 게임 저장. 성공 여부 반환 */
  saveGame: () => boolean;
  /** 저장된 게임 불러와서 이어하기 */
  resumeGame: () => boolean;
  /** 저장본 삭제 */
  discardSaved: () => void;
  reset: () => void;
}

export const useGameStore = create<GameState>((set, get) => ({
  phase: "setup",
  gameId: null,
  digitCount: 5,
  difficulty: "hard",
  hints: [],
  checkedHints: [],
  attempts: [],
  score: null,
  review: null,
  guess: [],
  selected: 0,
  pencilMode: false,
  pencil: [],
  freeNotes: "",
  startedAt: 0,
  cellText: [],
  textMode: false,
  baseHintCount: 0,

  startGame: ({ gameId, digitCount, difficulty, hints }) =>
    set({
      phase: "playing",
      gameId,
      digitCount,
      difficulty,
      hints,
      checkedHints: [],
      attempts: [],
      score: null,
      review: null,
      guess: emptyGuess(digitCount),
      selected: 0,
      pencilMode: false,
      pencil: emptyPencil(digitCount),
      freeNotes: "",
      startedAt: Date.now(),
      cellText: Array(digitCount).fill(""),
      textMode: false,
      baseHintCount: hints.length,
    }),
  addHint: (text) => set((s) => ({ hints: [...s.hints, text] })),
  toggleHintChecked: (index) =>
    set((s) => ({
      checkedHints: s.checkedHints.includes(index)
        ? s.checkedHints.filter((i) => i !== index)
        : [...s.checkedHints, index],
    })),
  addAttempt: (attempt) => set((s) => ({ attempts: [attempt, ...s.attempts] })),
  win: (score, review) => {
    clearSavedGame();
    set({ phase: "won", score, review });
  },

  select: (pos) => set({ selected: pos }),
  moveSelection: (delta) =>
    set((s) => ({ selected: Math.min(s.digitCount - 1, Math.max(0, s.selected + delta)) })),
  inputDigit: (digit) =>
    set((s) => {
      if (s.pencilMode) {
        const pencil = s.pencil.map((row) => [...row]);
        pencil[s.selected][digit] = !pencil[s.selected][digit];
        return { pencil };
      }
      const guess = [...s.guess];
      guess[s.selected] = digit;
      return { guess, selected: Math.min(s.digitCount - 1, s.selected + 1) };
    }),
  erase: () =>
    set((s) => {
      const guess = [...s.guess];
      if (guess[s.selected] !== null) {
        guess[s.selected] = null;
        return { guess };
      }
      // 빈 칸에서 지우기: 그 칸의 연필 메모를 비우고, 메모도 없으면 앞 칸으로
      if (s.pencil[s.selected]?.some(Boolean)) {
        const pencil = s.pencil.map((row) => [...row]);
        pencil[s.selected] = Array(10).fill(false);
        return { pencil };
      }
      const prev = Math.max(0, s.selected - 1);
      guess[prev] = null;
      return { guess, selected: prev };
    }),
  clearGuess: () => set((s) => ({ guess: emptyGuess(s.digitCount), selected: 0 })),
  togglePencilMode: () => set((s) => ({ pencilMode: !s.pencilMode })),
  clearPencil: () => set((s) => ({ pencil: emptyPencil(s.digitCount) })),
  deleteDigit: () =>
    set((s) => {
      if (s.guess[s.selected] !== null) {
        const guess = [...s.guess];
        guess[s.selected] = null;
        return { guess };
      }
      const pencil = s.pencil.map((row) => [...row]);
      pencil[s.selected] = Array(10).fill(false);
      return { pencil };
    }),
  toggleTextMode: () => set((s) => ({ textMode: !s.textMode })),
  setCellText: (pos, text) =>
    set((s) => {
      const cellText = [...s.cellText];
      cellText[pos] = text.slice(0, 6);
      return { cellText };
    }),
  setFreeNotes: (text) => set({ freeNotes: text }),
  saveGame: () => {
    const s = get();
    if (s.phase !== "playing" || !s.gameId) return false;
    const data = Object.fromEntries(SAVED_FIELDS.map((k) => [k, s[k]])) as Omit<SavedGame, "savedAt" | "elapsedMs">;
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify({ ...data, savedAt: Date.now(), elapsedMs: Date.now() - s.startedAt }));
      return true;
    } catch {
      return false;
    }
  },
  resumeGame: () => {
    const saved = readSavedGame();
    if (!saved) return false;
    const { elapsedMs, ...rest } = saved;
    delete (rest as Partial<SavedGame>).savedAt;
    set({
      ...rest,
      phase: "playing",
      // 저장해 둔 동안의 시간은 빼고 이어서 잰다
      startedAt: Date.now() - elapsedMs,
      score: null,
      review: null,
      pencilMode: false,
      textMode: false,
    });
    return true;
  },
  discardSaved: () => clearSavedGame(),
  reset: () =>
    set({
      phase: "setup",
      gameId: null,
      hints: [],
      checkedHints: [],
      attempts: [],
      score: null,
      review: null,
      guess: [],
      selected: 0,
      pencilMode: false,
      pencil: [],
      freeNotes: "",
      startedAt: 0,
      cellText: [],
      textMode: false,
      baseHintCount: 0,
    }),
}));
