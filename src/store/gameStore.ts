import { create } from "zustand";
import type { AttemptReview, CellFeedback } from "@/lib/puzzle/types";
import type { HintLevel } from "@/lib/entry";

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
  "gameId", "digitCount", "difficulty", "hintLevel", "hints", "checkedHints", "attempts",
  "guess", "selected", "pencil", "freeNotes", "startedAt", "cellText", "baseHintCount", "nickname",
] as const;
type SavedGame = Pick<GameState, (typeof SAVED_FIELDS)[number]> & { savedAt: number; elapsedMs: number };

/** 플레이어가 화면에서 바꾸는 것들 (저장하지 않으면 사라지는 것) */
const BOARD_FIELDS = ["guess", "pencil", "cellText", "freeNotes", "checkedHints"] as const;

/**
 * "저장 이후 보드에 바뀐 게 있는지" 비교용 서명.
 * 제출 기록·추가 힌트는 서버에 이미 남는 일이라 저장본에 자동 반영하므로 여기서 뺀다.
 */
export function boardSignature(s: Pick<GameState, (typeof BOARD_FIELDS)[number]>): string {
  return JSON.stringify(BOARD_FIELDS.map((k) => s[k]));
}

/** 제출·추가 힌트처럼 서버에 이미 기록된 일은 저장본에도 바로 반영 (안 그러면 이어할 때 점수·기록이 어긋남) */
function syncServerFactsToSave(s: Pick<GameState, "gameId" | "attempts" | "hints" | "baseHintCount">) {
  const saved = readSavedGame();
  if (!saved || saved.gameId !== s.gameId) return;
  try {
    localStorage.setItem(
      SAVE_KEY,
      JSON.stringify({ ...saved, attempts: s.attempts, hints: s.hints, baseHintCount: s.baseHintCount })
    );
  } catch {
    /* 무시 */
  }
}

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
  /** 마지막으로 저장한 시점의 보드 서명 (저장 안 했으면 null) */
  lastSavedSig: string | null;
  /** 판을 시작한 직후의 보드 서명 (아무것도 안 했으면 나갈 때 묻지 않으려고) */
  startSig: string | null;

  startGame: (payload: { gameId: string; digitCount: number; difficulty: Difficulty; hintLevel: HintLevel; hints: string[]; nickname: string }) => void;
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
  lastSavedSig: null,
  startSig: null,

  startGame: ({ gameId, digitCount, difficulty, hintLevel, hints, nickname }) => {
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
      startSig: boardSignature(board),
      phase: "playing",
      gameId,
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
      lastSavedSig: null,
    });
  },
  addHint: (text) => {
    set((s) => ({ hints: [...s.hints, text] }));
    syncServerFactsToSave(get());
  },
  toggleHintChecked: (index) =>
    set((s) => ({
      checkedHints: s.checkedHints.includes(index)
        ? s.checkedHints.filter((i) => i !== index)
        : [...s.checkedHints, index],
    })),
  addAttempt: (attempt) => {
    set((s) => ({ attempts: [attempt, ...s.attempts] }));
    syncServerFactsToSave(get());
  },
  win: (score, review) => {
    clearSavedGame();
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
      set({ lastSavedSig: boardSignature(s) });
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
    // 칸 이름(a, b, c…)이 없던 예전 저장본이면 붙여 준다
    if (!rest.cellText?.some(Boolean)) rest.cellText = Array.from({ length: rest.digitCount }, (_, i) => "abcdefgh"[i]);
    rest.hintLevel ??= "few";
    set({
      ...rest,
      phase: "playing",
      // 저장해 둔 동안의 시간은 빼고 이어서 잰다
      startedAt: Date.now() - elapsedMs,
      score: null,
      review: null,
      pencilMode: false,
      textMode: false,
      // 불러온 직후는 저장본과 같은 상태
      lastSavedSig: boardSignature(rest),
      startSig: null,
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
      lastSavedSig: null,
    }),
}));
