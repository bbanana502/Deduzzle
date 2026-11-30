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
  /** 되돌리기용 이전 보드 상태 (최근 50개) */
  history: { guess: (number | null)[]; pencil: Pencil; selected: number }[];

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
  undo: () => void;
  setFreeNotes: (text: string) => void;
  reset: () => void;
}

/** 보드를 바꾸기 전 상태를 기록해 되돌리기에 쓴다 */
const snapshot = (s: GameState) => ({
  history: [...s.history.slice(-49), { guess: s.guess, pencil: s.pencil, selected: s.selected }],
});

export const useGameStore = create<GameState>((set) => ({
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
  history: [],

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
      history: [],
    }),
  addHint: (text) => set((s) => ({ hints: [...s.hints, text] })),
  toggleHintChecked: (index) =>
    set((s) => ({
      checkedHints: s.checkedHints.includes(index)
        ? s.checkedHints.filter((i) => i !== index)
        : [...s.checkedHints, index],
    })),
  addAttempt: (attempt) => set((s) => ({ attempts: [attempt, ...s.attempts] })),
  win: (score, review) => set({ phase: "won", score, review }),

  select: (pos) => set({ selected: pos }),
  moveSelection: (delta) =>
    set((s) => ({ selected: Math.min(s.digitCount - 1, Math.max(0, s.selected + delta)) })),
  inputDigit: (digit) =>
    set((s) => {
      if (s.pencilMode) {
        const pencil = s.pencil.map((row) => [...row]);
        pencil[s.selected][digit] = !pencil[s.selected][digit];
        return { ...snapshot(s), pencil };
      }
      const guess = [...s.guess];
      guess[s.selected] = digit;
      return { ...snapshot(s), guess, selected: Math.min(s.digitCount - 1, s.selected + 1) };
    }),
  erase: () =>
    set((s) => {
      const guess = [...s.guess];
      if (guess[s.selected] !== null) {
        guess[s.selected] = null;
        return { ...snapshot(s), guess };
      }
      // 빈 칸에서 지우기: 그 칸의 연필 메모를 비우고, 메모도 없으면 앞 칸으로
      if (s.pencil[s.selected]?.some(Boolean)) {
        const pencil = s.pencil.map((row) => [...row]);
        pencil[s.selected] = Array(10).fill(false);
        return { ...snapshot(s), pencil };
      }
      const prev = Math.max(0, s.selected - 1);
      guess[prev] = null;
      return { ...snapshot(s), guess, selected: prev };
    }),
  clearGuess: () => set((s) => ({ ...snapshot(s), guess: emptyGuess(s.digitCount), selected: 0 })),
  togglePencilMode: () => set((s) => ({ pencilMode: !s.pencilMode })),
  clearPencil: () => set((s) => ({ ...snapshot(s), pencil: emptyPencil(s.digitCount) })),
  undo: () =>
    set((s) => {
      const last = s.history[s.history.length - 1];
      if (!last) return {};
      return { ...last, history: s.history.slice(0, -1) };
    }),
  setFreeNotes: (text) => set({ freeNotes: text }),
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
      history: [],
    }),
}));
