import { NextRequest, NextResponse } from "next/server";
import { getUserId } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { buildReview, computeFeedback } from "@/lib/puzzle/engine";
import { calculateScore } from "@/lib/puzzle/score";
import type { GameRow, AttemptRow } from "@/lib/supabase/types";

type GuessGame = Pick<
  GameRow,
  "user_id" | "status" | "digit_count" | "difficulty" | "answer" | "wrong_guesses" | "extra_hints_used"
>;

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const admin = createAdminClient();
  const { id } = await params;

  // 인증, body 파싱, 게임 조회를 한 번에 병렬로 처리한다 (소유자 검사는 결과를 받은 뒤 수행).
  const [userId, body, { data: game, error }] = await Promise.all([
    getUserId(),
    request.json().catch(() => null),
    admin
      .from("games")
      .select("user_id, status, digit_count, difficulty, answer, wrong_guesses, extra_hints_used")
      .eq("id", id)
      .single<GuessGame>(),
  ]);

  if (!userId) {
    return NextResponse.json({ error: "로그인이 필요합니다." }, { status: 401 });
  }
  if (error || !game || game.user_id !== userId) {
    return NextResponse.json({ error: "게임을 찾을 수 없습니다." }, { status: 404 });
  }
  if (game.status !== "playing") {
    return NextResponse.json({ error: "이미 종료된 게임입니다." }, { status: 400 });
  }

  const guess = body?.guess;
  const isValidShape =
    Array.isArray(guess) &&
    guess.length === game.digit_count &&
    guess.every((d) => Number.isInteger(d) && d >= 0 && d <= 9) &&
    new Set(guess).size === guess.length;

  if (!isValidShape) {
    return NextResponse.json(
      { error: `서로 다른 숫자로 이루어진 ${game.digit_count}자리 숫자를 입력해주세요.` },
      { status: 400 }
    );
  }

  const isCorrect = guess.every((d: number, i: number) => d === game.answer[i]);
  const insertAttempt = admin
    .from("attempts")
    .insert({ game_id: id, guess, is_correct: isCorrect })
    .select("guess, is_correct, created_at")
    .single<Pick<AttemptRow, "guess" | "is_correct" | "created_at">>();

  if (!isCorrect) {
    await Promise.all([
      insertAttempt,
      admin.from("games").update({ wrong_guesses: game.wrong_guesses + 1 }).eq("id", id),
    ]);
    // 하드모드는 어디가 틀렸는지 알려주지 않는다. 이지모드만 자리별 피드백을 공개한다.
    if (game.difficulty === "easy") {
      return NextResponse.json({ correct: false, feedback: computeFeedback(guess, game.answer) });
    }
    return NextResponse.json({ correct: false });
  }

  const score = calculateScore({
    digitCount: game.digit_count,
    extraHintsUsed: game.extra_hints_used,
    wrongGuesses: game.wrong_guesses,
  });

  // 정답 기록 저장, 게임 종료 처리, 이전 시도 조회를 동시에 진행하고 복기는 메모리에서 합친다.
  const [{ data: winning }, , { data: previous }] = await Promise.all([
    insertAttempt,
    admin
      .from("games")
      .update({ status: "won", score, finished_at: new Date().toISOString() })
      .eq("id", id),
    admin
      .from("attempts")
      .select("guess, is_correct, created_at")
      .eq("game_id", id)
      .eq("is_correct", false)
      .order("created_at", { ascending: true })
      .returns<Pick<AttemptRow, "guess" | "is_correct" | "created_at">[]>(),
  ]);

  const attempts = [
    ...(previous ?? []),
    winning ?? { guess, is_correct: true, created_at: new Date().toISOString() },
  ];

  const review = buildReview(
    attempts.map((a) => ({ guess: a.guess, isCorrect: a.is_correct, createdAt: a.created_at })),
    game.answer
  );

  return NextResponse.json({ correct: true, score, review });
}
