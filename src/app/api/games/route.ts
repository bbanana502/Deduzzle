import { NextRequest, NextResponse } from "next/server";
import { getUserId } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { generatePuzzle, MIN_DIGITS, MAX_DIGITS } from "@/lib/puzzle/engine";
import { gameConfig } from "@/lib/env";

export async function POST(request: NextRequest) {
  // 인증 확인과 body 파싱은 서로 독립적이라 병렬로 처리한다.
  const [userId, body] = await Promise.all([
    getUserId(),
    request.json().catch(() => null),
  ]);

  if (!userId) {
    return NextResponse.json({ error: "로그인이 필요합니다." }, { status: 401 });
  }

  const digitCount = Number(body?.digitCount);
  const requestedHintCount = Number(body?.hintCount);
  const nickname = typeof body?.nickname === "string" && body.nickname.trim()
    ? body.nickname.trim().slice(0, 20)
    : null;
  const difficulty = body?.difficulty === "easy" ? "easy" : "hard";
  const { maxHintCount, rateLimitWindowMs, rateLimitMaxGames } = gameConfig;

  // 잘못된 요청은 DB를 건드리기 전에 걸러낸다.
  if (
    !Number.isInteger(digitCount) ||
    digitCount < MIN_DIGITS ||
    digitCount > MAX_DIGITS
  ) {
    return NextResponse.json(
      { error: `자릿수는 ${MIN_DIGITS}~${MAX_DIGITS} 사이여야 합니다.` },
      { status: 400 }
    );
  }
  if (
    !Number.isInteger(requestedHintCount) ||
    requestedHintCount < 1 ||
    requestedHintCount > maxHintCount
  ) {
    return NextResponse.json(
      { error: `힌트 개수는 1~${maxHintCount} 사이여야 합니다.` },
      { status: 400 }
    );
  }

  const admin = createAdminClient();
  const since = new Date(Date.now() - rateLimitWindowMs).toISOString();

  // rate limit 확인과 닉네임 저장/조회를 동시에 진행한다.
  const [{ count: recentGameCount }, resolvedNickname] = await Promise.all([
    admin
      .from("games")
      .select("id", { count: "exact", head: true })
      .eq("user_id", userId)
      .gte("created_at", since),
    nickname
      ? admin
          .from("profiles")
          .upsert({ id: userId, nickname })
          .then(() => nickname)
      : admin
          .from("profiles")
          .select("nickname")
          .eq("id", userId)
          .maybeSingle()
          .then(({ data }) => (data?.nickname as string | undefined) ?? "게스트"),
  ]);

  if ((recentGameCount ?? 0) >= rateLimitMaxGames) {
    return NextResponse.json(
      { error: "너무 자주 게임을 생성했어요. 잠시 후 다시 시도해주세요." },
      { status: 429 }
    );
  }

  const { answer, hints, remainingPool, minimumRequired } = generatePuzzle(
    digitCount,
    requestedHintCount
  );

  const { data: game, error } = await admin
    .from("games")
    .insert({
      user_id: userId,
      nickname: resolvedNickname,
      digit_count: digitCount,
      difficulty,
      answer,
      hints,
      remaining_pool: remainingPool,
      status: "playing",
    })
    .select("id")
    .single();

  if (error || !game) {
    return NextResponse.json({ error: "게임 생성에 실패했습니다." }, { status: 500 });
  }

  return NextResponse.json({
    gameId: game.id,
    digitCount,
    difficulty,
    hints: hints.map((h) => h.text),
    minimumRequired,
    adjustedToMinimum: requestedHintCount < minimumRequired,
  });
}
