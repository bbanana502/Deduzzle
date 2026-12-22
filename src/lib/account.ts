// 계정(프로필) 공통 규칙과 통계 계산. 서버 API와 화면이 같이 쓴다.
import { dailyCounts, kstDay, lastDays, streakDays } from "./dashboard";
import { computeTrophies, type Trophy } from "./trophies";

/** 계정 이름: 한글·영문·숫자·밑줄, 단어 사이 띄어쓰기 한 칸, 2~12자 (띄어쓰기 포함) */
export const USERNAME_MIN = 2;
export const USERNAME_MAX = 12;
export const USERNAME_RE = /^[가-힣a-zA-Z0-9_]+( [가-힣a-zA-Z0-9_]+)*$/;

/** 입력 정리: 앞뒤 공백 제거, 여러 칸 띄어쓰기는 한 칸으로 */
export function normalizeUsername(raw: string) {
  return raw.replace(/\s+/g, " ").trim();
}

/** 중복 판단용 키: 띄어쓰기를 빼고 소문자로 ("Ban Ana" = "banana"). DB의 profiles.username_key 와 같은 규칙 */
export function usernameKey(name: string) {
  return normalizeUsername(name).replace(/ /g, "").toLowerCase();
}

export function validateUsername(raw: string): string | null {
  const name = normalizeUsername(raw);
  if (name.length < USERNAME_MIN) return `${USERNAME_MIN}자 이상으로 지어주세요.`;
  if (name.length > USERNAME_MAX) return `${USERNAME_MAX}자까지 쓸 수 있어요. (띄어쓰기 포함)`;
  if (!USERNAME_RE.test(name)) return "한글, 영문, 숫자, 밑줄(_), 띄어쓰기만 쓸 수 있어요.";
  return null;
}

/** Google 이름 등에서 쓸 수 있는 글자만 남겨 계정 이름 후보를 만든다 (띄어쓰기는 한 칸으로 남김) */
export function suggestUsername(source: string | null | undefined): string {
  const cleaned = normalizeUsername((source ?? "").replace(/[^가-힣a-zA-Z0-9_ ]/g, "")).slice(0, USERNAME_MAX).trim();
  return cleaned.length >= USERNAME_MIN ? cleaned : "";
}

/** ilike 검색에서 _ 와 % 가 와일드카드로 해석되지 않게 */
export function escapeLike(s: string) {
  return s.replace(/[\\%_]/g, (c) => `\\${c}`);
}

export type GameRecord = {
  id: string;
  digit_count: number;
  hint_level: "few" | "normal" | "many";
  status: "playing" | "won";
  score: number | null;
  attempts: number;
  extra_hints: number;
  time_ms: number | null;
  created_at: string;
  finished_at: string | null;
};

export type ProfileStats = {
  played: number;
  solved: number;
  /** 푼 퍼즐 점수의 합 */
  totalScore: number;
  best: number | null;
  average: number | null;
  fastestMs: number | null;
  totalMs: number;
  /** 자릿수별 최고 점수·최단 시간 */
  byDigits: { digits: number; solved: number; best: number; fastestMs: number }[];
  /** 최근 푼 판 점수 (오래된 순, 최대 20판) */
  scoreTrend: { at: string; score: number; digits: number }[];
  /** 최근 14일 날마다 시작한 판·푼 판 */
  daily: { day: string; total: number; won: number }[];
  /** 연속으로 푼 날 수 */
  streak: number;
  /** 푼 날 수 (전체) */
  activeDays: number;
  /** 한 번에 맞힌 판 수 */
  oneShots: number;
  trophies: Trophy[];
};

type Row = {
  id: string;
  digit_count: number;
  hint_level?: "few" | "normal" | "many";
  status: "playing" | "won";
  score: number | null;
  wrong_guesses: number;
  extra_hints_used: number;
  created_at: string;
  finished_at: string | null;
};

export const GAME_COLUMNS_LEGACY = "id, digit_count, status, score, wrong_guesses, extra_hints_used, created_at, finished_at";
export const GAME_COLUMNS = `${GAME_COLUMNS_LEGACY}, hint_level`;

export function toRecord(r: Row): GameRecord {
  const done = r.status === "won" && r.finished_at;
  return {
    id: r.id,
    digit_count: r.digit_count,
    hint_level: r.hint_level ?? "few",
    status: r.status,
    score: r.score === null ? null : Number(r.score),
    attempts: r.wrong_guesses + (done ? 1 : 0),
    extra_hints: r.extra_hints_used,
    time_ms: done ? Math.max(0, new Date(r.finished_at!).getTime() - new Date(r.created_at).getTime()) : null,
    created_at: r.created_at,
    finished_at: r.finished_at,
  };
}

const round2 = (n: number) => Math.round(n * 100) / 100;

export function computeStats(records: GameRecord[], now = new Date()): ProfileStats {
  const won = records.filter((g) => g.status === "won" && g.score !== null);
  const scores = won.map((g) => g.score!);
  const times = won.map((g) => g.time_ms ?? 0);
  const digits = new Map<number, { solved: number; best: number; fastestMs: number }>();
  for (const g of won) {
    const d = digits.get(g.digit_count) ?? { solved: 0, best: 0, fastestMs: Infinity };
    d.solved++;
    d.best = Math.max(d.best, g.score!);
    d.fastestMs = Math.min(d.fastestMs, g.time_ms ?? Infinity);
    digits.set(g.digit_count, d);
  }
  const wonDays = won.map((g) => kstDay(g.finished_at ?? g.created_at));
  const streak = streakDays(wonDays, now);
  return {
    played: records.length,
    solved: won.length,
    totalScore: round2(scores.reduce((a, b) => a + b, 0)),
    best: scores.length ? Math.max(...scores) : null,
    average: scores.length ? round2(scores.reduce((a, b) => a + b, 0) / scores.length) : null,
    fastestMs: times.length ? Math.min(...times) : null,
    totalMs: times.reduce((a, b) => a + b, 0),
    byDigits: [...digits.entries()].sort((a, b) => a[0] - b[0]).map(([d, v]) => ({ digits: d, ...v })),
    scoreTrend: won
      .slice(0, 20)
      .reverse()
      .map((g) => ({ at: g.finished_at ?? g.created_at, score: g.score!, digits: g.digit_count })),
    daily: dailyCounts(records, lastDays(14, now)),
    streak,
    activeDays: new Set(wonDays).size,
    oneShots: won.filter((g) => g.attempts === 1).length,
    trophies: computeTrophies(records, streak),
  };
}

export function fmtDuration(ms: number) {
  const s = Math.round(ms / 1000);
  const m = Math.floor(s / 60);
  if (m >= 60) return `${Math.floor(m / 60)}시간 ${m % 60}분`;
  return m > 0 ? `${m}분 ${String(s % 60).padStart(2, "0")}초` : `${s}초`;
}
