import { getUserId } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import type { ActiveGame, BoardSnapshot } from "@/lib/game/board";
import { jsonError, jsonNoStore } from "@/lib/server/http";
import { expireStaleGames } from "@/lib/server/playTtl";

type Row = {
  id: string;
  digit_count: number;
  hint_level: ActiveGame["hintLevel"];
  nickname: string;
  hints: { text: string }[];
  extra_hints_used: number;
  board: BoardSnapshot | null;
  board_saved_at: string | null;
  created_at: string;
  daily_day?: string | null;
  challenge_of?: string | null;
  custom_id?: string | null;
};

/**
 * 이어할 수 있는 판 (가장 최근에 시작한 진행 중인 판 하나).
 * 새로고침·다른 기기에서도 서버에 저장된 보드로 그대로 이어서 풀 수 있다. 없으면 { game: null }.
 * 정답·남은 힌트 풀은 내보내지 않는다.
 */
export async function GET() {
  const userId = await getUserId();
  if (!userId) return jsonNoStore({ game: null });

  const admin = createAdminClient();
  // 하루 넘게 손대지 않은 판은 끝난 것으로 정리하고 나서 찾는다
  await expireStaleGames(admin, userId);
  // daily_day·challenge_of(0012 마이그레이션)가 없으면 빼고 다시 읽는다
  const base = "id, digit_count, hint_level, nickname, hints, extra_hints_used, board, board_saved_at, created_at";
  const load = (cols: string) => admin
    .from("games")
    .select(cols)
    .eq("user_id", userId)
    .eq("status", "playing")
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle<Row>();
  let { data: row, error } = await load(`${base}, daily_day, challenge_of, custom_id`);
  if (error?.code === "42703") ({ data: row, error } = await load(`${base}, daily_day, challenge_of`));
  if (error?.code === "42703") ({ data: row, error } = await load(base));
  if (error) return jsonError("저장된 게임을 불러오지 못했어요.", 500);
  if (!row) return jsonNoStore({ game: null });

  // cause 칸(0006 마이그레이션)이 없으면 빼고 다시 읽는다
  const loadAttempts = (cols: string) =>
    admin
      .from("attempts")
      .select(cols)
      .eq("game_id", row.id)
      .eq("is_correct", false)
      .order("created_at", { ascending: false })
      .returns<{ id: string; guess: number[]; cause?: string | null }[]>();
  const withCause = await loadAttempts("id, guess, cause");
  const attempts = withCause.error?.code === "42703" ? (await loadAttempts("id, guess")).data : withCause.data;

  const game: ActiveGame = {
    gameId: row.id,
    digitCount: row.digit_count,
    hintLevel: row.hint_level ?? "few",
    nickname: row.nickname,
    hints: row.hints.map((h) => h.text),
    baseHintCount: row.hints.length - row.extra_hints_used,
    attempts: (attempts ?? []).map((a) => ({ id: a.id, guess: a.guess, cause: a.cause ?? undefined })),
    board: row.board,
    savedAt: row.board_saved_at ?? row.created_at,
    dailyDay: row.daily_day ?? null,
    challengeOf: row.challenge_of ?? null,
    customId: row.custom_id ?? null,
  };
  return jsonNoStore({ game });
}
