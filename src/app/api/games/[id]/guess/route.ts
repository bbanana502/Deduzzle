import { NextRequest, NextResponse } from "next/server";
import { getUserId } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { buildReview } from "@/lib/puzzle/engine";
import { calculateScore } from "@/lib/puzzle/score";
import type { GameRow, AttemptRow } from "@/lib/supabase/types";
import { DUPLICATE_REQUEST, jsonError } from "@/lib/server/http";

type GuessGame = Pick<
  GameRow,
  "user_id" | "status" | "digit_count" | "difficulty" | "answer" | "wrong_guesses" | "extra_hints_used"
> & { hint_level?: "few" | "normal" | "many" };

const GAME_COLUMNS = "user_id, status, digit_count, difficulty, answer, wrong_guesses, extra_hints_used";

/** hint_level 칸(0004 마이그레이션)이 아직 없는 DB에서도 동작하도록 없으면 빼고 다시 조회 */
async function loadGame(admin: ReturnType<typeof createAdminClient>, id: string) {
  const first = await admin.from("games").select(`${GAME_COLUMNS}, hint_level`).eq("id", id).single<GuessGame>();
  if (first.error?.code !== "42703") return first;
  return admin.from("games").select(GAME_COLUMNS).eq("id", id).single<GuessGame>();
}

/**
 * 예열용: 게임 화면이 열려 있는 동안 주기적으로 호출해 이 함수가 잠들지 않게 한다
 * (첫 정답 제출이 콜드 스타트로 느려지는 것 방지). DB는 건드리지 않는다.
 */
export function GET() {
  return new NextResponse(null, { status: 204, headers: { "Cache-Control": "no-store" } });
}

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
    loadGame(admin, id),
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
    guess.every((d) => Number.isInteger(d) && d >= 0 && d <= 9);

  if (!isValidShape) {
    return NextResponse.json(
      { error: `${game.digit_count}자리 숫자를 모두 입력해주세요.` },
      { status: 400 }
    );
  }

  const isCorrect = guess.every((d: number, i: number) => d === game.answer[i]);
  const recordAttempt = () =>
    admin
      .from("attempts")
      .insert({ game_id: id, guess, is_correct: isCorrect })
      .select("guess, is_correct, created_at")
      .single<Pick<AttemptRow, "guess" | "is_correct" | "created_at">>();

  if (!isCorrect) {
    // 읽었을 때 값 그대로일 때만 올린다: 같은 제출이 동시에 두 번 와도(더블 클릭) 오답은 한 번만 센다
    const { data: bumped } = await admin
      .from("games")
      .update({ wrong_guesses: game.wrong_guesses + 1 })
      .eq("id", id)
      .eq("status", "playing")
      .eq("wrong_guesses", game.wrong_guesses)
      .select("id");
    if (!bumped?.length) return jsonError(DUPLICATE_REQUEST, 409);
    await recordAttempt();
    // 풀이 중에는 어디가 틀렸는지 알려주지 않는다 (찍기 방지). 칸별 결과는 다 푼 뒤 복기로만.
    return NextResponse.json({ correct: false });
  }

  const score = calculateScore({
    digitCount: game.digit_count,
    extraHintsUsed: game.extra_hints_used,
    wrongGuesses: game.wrong_guesses,
    level: game.hint_level ?? "few",
  });

  // 아직 진행 중일 때만 끝낸다: 정답이 두 번 제출돼도 점수·기록은 한 번만 남는다
  const [{ data: finished }, { data: previous }] = await Promise.all([
    admin
      .from("games")
      .update({ status: "won", score, finished_at: new Date().toISOString(), board: null })
      .eq("id", id)
      .eq("status", "playing")
      .eq("wrong_guesses", game.wrong_guesses)
      .eq("extra_hints_used", game.extra_hints_used)
      .select("id"),
    admin
      .from("attempts")
      .select("guess, is_correct, created_at")
      .eq("game_id", id)
      .eq("is_correct", false)
      .order("created_at", { ascending: true })
      .returns<Pick<AttemptRow, "guess" | "is_correct" | "created_at">[]>(),
  ]);
  if (!finished?.length) return jsonError(DUPLICATE_REQUEST, 409);
  const { data: winning } = await recordAttempt();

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
