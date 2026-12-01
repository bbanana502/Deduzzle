import { NextRequest, NextResponse } from "next/server";
import { getAuthInfo } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { generatePuzzle, MIN_DIGITS, MAX_DIGITS } from "@/lib/puzzle/engine";
import { gameConfig } from "@/lib/env";

export async function POST(request: NextRequest) {
  // 인증 확인과 body 파싱은 서로 독립적이라 병렬로 처리한다.
  const [auth, body] = await Promise.all([
    getAuthInfo(),
    request.json().catch(() => null),
  ]);
  const userId = auth?.userId;

  if (!userId) {
    return NextResponse.json({ error: "로그인이 필요합니다." }, { status: 401 });
  }

  const digitCount = Number(body?.digitCount);
  const requestedHintCount = Number(body?.hintCount);
  let nickname = typeof body?.nickname === "string" && body.nickname.trim()
    ? body.nickname.trim().slice(0, 20)
    : null;
  const admin = createAdminClient();

  // 계정 이름을 정한 Google 사용자는 항상 그 이름으로 기록된다 (판마다 다른 닉네임 불가)
  let username: string | null = null;
  if (!auth.isAnonymous) {
    const { data } = await admin.from("profiles").select("username").eq("id", userId).maybeSingle<{ username: string | null }>();
    username = data?.username ?? null;
    if (username) nickname = username;
  }
  const difficulty = body?.difficulty === "easy" ? "easy" : "hard";
  // 힌트 양: 적음 = 답이 하나로 정해지는 최소 조합만, 적당함·많음 = 그 위에 참인 힌트를 더 얹음
  const HINT_AMOUNT_EXTRA = { few: 0, normal: 2, many: 4 } as const;
  const hintAmount: keyof typeof HINT_AMOUNT_EXTRA =
    body?.hintAmount === "normal" || body?.hintAmount === "many" ? body.hintAmount : "few";
  const { maxHintCount, rateLimitWindowMs, rateLimitMaxGames } = gameConfig;

  // 닉네임은 필수: 랭킹과 성적표에 표시된다
  if (!nickname) {
    return NextResponse.json({ error: "닉네임을 입력해주세요." }, { status: 400 });
  }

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

  const since = new Date(Date.now() - rateLimitWindowMs).toISOString();

  // rate limit 확인과 닉네임 저장/조회를 동시에 진행한다.
  const [{ count: recentGameCount }, resolvedNickname] = await Promise.all([
    admin
      .from("games")
      .select("id", { count: "exact", head: true })
      .eq("user_id", userId)
      .gte("created_at", since),
    admin
      .from("profiles")
      .upsert(username ? { id: userId, nickname, username } : { id: userId, nickname })
      .then(() => nickname),
  ]);

  if ((recentGameCount ?? 0) >= rateLimitMaxGames) {
    return NextResponse.json(
      { error: "너무 자주 게임을 생성했어요.\n잠시 후 다시 시도해주세요." },
      { status: 429 }
    );
  }

  const { answer, hints, remainingPool, minimumRequired } = generatePuzzle(
    digitCount,
    requestedHintCount,
    undefined,
    HINT_AMOUNT_EXTRA[hintAmount]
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
