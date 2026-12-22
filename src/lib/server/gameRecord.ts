import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { buildReview } from "@/lib/puzzle/engine";
import type { AttemptReview } from "@/lib/puzzle/types";

export type GameRecordView = {
  id: string;
  nickname: string;
  username: string | null;
  digitCount: number;
  hintLevel: "few" | "normal" | "many";
  status: "playing" | "won" | "abandoned";
  score: number | null;
  wrongGuesses: number;
  extraHints: number;
  causeReveals: number;
  createdAt: string;
  finishedAt: string | null;
  hidden: boolean;
  hints: string[];
  /** 처음 받은 힌트 수 (이후는 추가 힌트) */
  baseHintCount: number;
  /** 정답: 다 푼 판이거나 관리자일 때만 */
  answer: number[] | null;
  /** 시도 (오래된 순). 정답을 볼 수 있을 때만 칸별 결과(feedback)가 붙는다 */
  attempts: (Omit<AttemptReview, "feedback"> & { feedback?: AttemptReview["feedback"]; cause?: string | null })[];
  /** 보는 사람이 이 판의 주인인지 */
  mine: boolean;
};

type Row = {
  id: string;
  user_id: string;
  nickname: string;
  digit_count: number;
  hint_level?: "few" | "normal" | "many";
  status: "playing" | "won" | "abandoned";
  score: number | null;
  wrong_guesses: number;
  extra_hints_used: number;
  cause_reveals?: number;
  created_at: string;
  finished_at: string | null;
  hidden?: boolean;
  answer: number[];
  hints: { text: string }[];
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * 게임 기록 한 판 (/g/<id>).
 * - 다 푼 판(숨기지 않은): 누구나 — 링크로 공유·문의 첨부용
 * - 진행 중·숨긴 판: 주인과 관리자만. 주인에게는 정답을 보여주지 않는다 (풀이 중이므로)
 * 볼 수 없으면 null (페이지는 404)
 */
export async function loadGameRecord(id: string, viewer: { userId: string | null; isAdmin: boolean }): Promise<GameRecordView | null> {
  if (!UUID.test(id)) return null;
  const admin = createAdminClient();
  const { data: g } = await admin
    .from("games")
    .select("id, user_id, nickname, digit_count, hint_level, status, score, wrong_guesses, extra_hints_used, cause_reveals, created_at, finished_at, hidden, answer, hints")
    .eq("id", id)
    .maybeSingle<Row>();
  if (!g) return null;

  const mine = viewer.userId !== null && g.user_id === viewer.userId;
  const won = g.status === "won";
  const publicOk = won && !g.hidden;
  if (!publicOk && !mine && !viewer.isAdmin) return null;
  const showAnswer = won || viewer.isAdmin;

  const [{ data: attempts }, { data: profile }] = await Promise.all([
    admin
      .from("attempts")
      .select("guess, is_correct, created_at, cause")
      .eq("game_id", id)
      .order("created_at", { ascending: true })
      .returns<{ guess: number[]; is_correct: boolean; created_at: string; cause: string | null }[]>(),
    admin.from("profiles").select("username").eq("id", g.user_id).maybeSingle<{ username: string | null }>(),
  ]);
  const list = attempts ?? [];
  const reviewed = showAnswer
    ? buildReview(list.map((a) => ({ guess: a.guess, isCorrect: a.is_correct, createdAt: a.created_at })), g.answer)
    : null;

  return {
    id: g.id,
    nickname: g.nickname,
    username: profile?.username ?? null,
    digitCount: g.digit_count,
    hintLevel: g.hint_level ?? "few",
    status: g.status,
    score: g.score === null ? null : Number(g.score),
    wrongGuesses: g.wrong_guesses,
    extraHints: g.extra_hints_used,
    causeReveals: g.cause_reveals ?? 0,
    createdAt: g.created_at,
    finishedAt: g.finished_at,
    hidden: !!g.hidden,
    hints: (g.hints ?? []).map((h) => h.text),
    baseHintCount: (g.hints ?? []).length - g.extra_hints_used,
    answer: showAnswer ? g.answer : null,
    attempts: list.map((a, i) => ({
      guess: a.guess,
      isCorrect: a.is_correct,
      createdAt: a.created_at,
      feedback: reviewed?.[i].feedback,
      cause: a.cause,
    })),
    mine,
  };
}
