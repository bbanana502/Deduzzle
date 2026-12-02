import { NextRequest, NextResponse } from "next/server";
import { getAuthInfo } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { generatePuzzle, MIN_DIGITS, MAX_DIGITS, type HintLevel } from "@/lib/puzzle/engine";
import { gameConfig } from "@/lib/env";

/** 예열용: 처음 화면·설정 화면에서 미리 불러 첫 "게임 시작"이 콜드 스타트로 느려지지 않게 한다 (DB 접근 없음) */
export function GET() {
  return new NextResponse(null, { status: 204, headers: { "Cache-Control": "no-store" } });
}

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
  // 이지/하드 모드는 없앴다: 풀이 중에는 칸별 정답 여부를 알려주지 않고, 다 풀면 복기로 보여준다
  const difficulty = "hard";
  // 힌트 양 = 개수 + 난이도 (적음: 최소·어려움 / 적당함: 무난 / 많음: 넉넉·쉬움) — engine의 HintLevel 참고
  const hintAmount: HintLevel = body?.hintAmount === "normal" || body?.hintAmount === "many" ? body.hintAmount : "few";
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
    hintAmount
  );

  const row = {
    user_id: userId,
    nickname: resolvedNickname,
    digit_count: digitCount,
    difficulty,
    hint_level: hintAmount,
    answer,
    hints,
    remaining_pool: remainingPool,
    status: "playing",
  };
  let { data: game, error } = await admin.from("games").insert(row).select("id").single();
  // hint_level 칸이 아직 없는 DB(마이그레이션 전)면 그 칸만 빼고 다시 저장
  if (error?.code === "42703" || error?.code === "PGRST204") {
    const { hint_level: _omit, ...legacy } = row;
    void _omit;
    ({ data: game, error } = await admin.from("games").insert(legacy).select("id").single());
  }

  if (error || !game) {
    return NextResponse.json({ error: "게임 생성에 실패했습니다." }, { status: 500 });
  }

  return NextResponse.json({
    gameId: game.id,
    digitCount,
    difficulty,
    hintLevel: hintAmount,
    hints: hints.map((h) => h.text),
    minimumRequired,
    adjustedToMinimum: requestedHintCount < minimumRequired,
  });
}
