import { create } from "zustand";
import type { AttemptReview, CellFeedback } from "@/lib/puzzle/types";
import type { HintLevel } from "@/lib/entry";
import type { ActiveGame } from "@/lib/game/board";

export type Difficulty = "easy" | "hard";

export type ClientAttempt = {
  guess: number[];
  correct: boolean;
  /** 이지모드에서만 채워짐 — 자리별 정확/포함/불일치 피드백 */
  feedback?: CellFeedback[];
  /** 서버의 시도 id (원인 보기에 쓴다) */
  id?: string;
  /** 이미 본 오답 원인 */
  cause?: string;
};

/** 스도쿠 연필 메모: pencil[position][digit] === true 면 그 칸에 후보로 적어둔 숫자 */
export type Pencil = boolean[][];

type Phase = "setup" | "playing" | "won";

const emptyPencil = (n: number): Pencil => Array.from({ length: n }, () => Array(10).fill(false));
const emptyGuess = (n: number): (number | null)[] => Array(n).fill(null);

interface GameState {
  phase: Phase;
  gameId: string | null;
  /** 오늘의 퍼즐이면 그 날짜 (공유·결과 화면용) */
  dailyDay: string | null;
  /** 친구 도전이면 도전한 원래 판 */
  challengeOf: string | null;
  /** 문제 만들기로 만든 문제를 푸는 중이면 그 문제 */
  customId: string | null;
  digitCount: number;
  difficulty: Difficulty;
  /** 힌트 양 (= 난이도) */
  hintLevel: HintLevel;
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
  /** 이번 판 닉네임 (랭킹·성적표 표시용) */
  nickname: string;
  /** 정답을 맞힌 시각 (성적표의 걸린 시간) */
  finishedAt: number;

  startGame: (payload: { gameId: string; digitCount: number; difficulty: Difficulty; hintLevel: HintLevel; hints: string[]; nickname: string; dailyDay?: string | null; challengeOf?: string | null; customId?: string | null }) => void;
  addHint: (text: string) => void;
  toggleHintChecked: (index: number) => void;
  addAttempt: (attempt: ClientAttempt) => void;
  setAttemptCause: (id: string, cause: string) => void;
  win: (score: number, review: AttemptReview[]) => void;

  select: (pos: number) => void;
  moveSelection: (delta: number) => void;
  /** 숫자 키 입력: 메모 모드면 연필 메모 토글, 아니면 칸에 쓰고 다음 칸으로 */
  inputDigit: (digit: number) => void;
  erase: () => void;
  clearGuess: () => void;
  togglePencilMode: () => void;
  clearPencil: () => void;
  /** 후보 표에서 칸(pos)의 숫자(digit) 후보 표시를 켜고 끈다 */
  togglePencil: (pos: number, digit: number) => void;
  /** 선택한 칸의 숫자만 지운다 (숫자가 없으면 그 칸의 연필 메모를 지운다) */
  deleteDigit: () => void;
  toggleTextMode: () => void;
  setCellText: (pos: number, text: string) => void;
  setFreeNotes: (text: string) => void;
  /** 서버에 저장된 판을 불러와서 이어하기 */
  resumeGame: (game: ActiveGame) => void;
  reset: () => void;
}

export const useGameStore = create<GameState>((set) => ({
  phase: "setup",
  gameId: null,
  dailyDay: null,
  challengeOf: null,
  customId: null,
  digitCount: 5,
  difficulty: "hard",
  hintLevel: "few",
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
  nickname: "",
  finishedAt: 0,

  startGame: ({ gameId, digitCount, difficulty, hintLevel, hints, nickname, dailyDay = null, challengeOf = null, customId = null }) => {
    const board = {
      guess: emptyGuess(digitCount),
      pencil: emptyPencil(digitCount),
      // 칸 이름 a, b, c… 를 왼쪽부터 자동으로 붙여 둔다 (메모에서 식 세우기용)
      cellText: Array.from({ length: digitCount }, (_, i) => "abcdefgh"[i]),
      freeNotes: "",
      checkedHints: [] as number[],
    };
    set({
      ...board,
      phase: "playing",
      gameId,
      dailyDay,
      challengeOf,
      customId,
      digitCount,
      difficulty,
      hintLevel,
      hints,
      attempts: [],
      score: null,
      review: null,
      selected: 0,
      pencilMode: false,
      startedAt: Date.now(),
      textMode: false,
      baseHintCount: hints.length,
      nickname,
      finishedAt: 0,
    });
  },
  addHint: (text) => set((s) => ({ hints: [...s.hints, text] })),
  toggleHintChecked: (index) =>
    set((s) => ({
      checkedHints: s.checkedHints.includes(index)
        ? s.checkedHints.filter((i) => i !== index)
        : [...s.checkedHints, index],
    })),
  addAttempt: (attempt) => set((s) => ({ attempts: [attempt, ...s.attempts] })),
  setAttemptCause: (id, cause) =>
    set((s) => ({ attempts: s.attempts.map((a) => (a.id === id ? { ...a, cause } : a)) })),
  win: (score, review) => {
    set({ phase: "won", score, review, finishedAt: Date.now() });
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
  togglePencil: (pos, digit) =>
    set((s) => {
      if (!s.pencil[pos]) return {};
      const pencil = s.pencil.map((row) => [...row]);
      pencil[pos][digit] = !pencil[pos][digit];
      return { pencil };
    }),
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
  resumeGame: (game) => {
    const n = game.digitCount;
    const board = game.board;
    set({
      phase: "playing",
      gameId: game.gameId,
      dailyDay: game.dailyDay ?? null,
      challengeOf: game.challengeOf ?? null,
      customId: game.customId ?? null,
      digitCount: n,
      difficulty: "hard",
      hintLevel: game.hintLevel,
      hints: game.hints,
      baseHintCount: game.baseHintCount,
      attempts: game.attempts.map((a) => ({ id: a.id, guess: a.guess, correct: false, cause: a.cause })),
      nickname: game.nickname,
      guess: board?.guess ?? emptyGuess(n),
      selected: board?.selected ?? 0,
      pencil: board?.pencil ?? emptyPencil(n),
      // 칸 이름(a, b, c…)이 없으면 붙여 준다
      cellText: board?.cellText?.some(Boolean) ? board.cellText : Array.from({ length: n }, (_, i) => "abcdefgh"[i]),
      freeNotes: board?.freeNotes ?? "",
      checkedHints: board?.checkedHints ?? [],
      // 저장해 둔 동안의 시간은 빼고 이어서 잰다
      startedAt: Date.now() - (board?.elapsedMs ?? 0),
      score: null,
      review: null,
      pencilMode: false,
      textMode: false,
      finishedAt: 0,
    });
  },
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
