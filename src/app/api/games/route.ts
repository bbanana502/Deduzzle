import { NextRequest, NextResponse } from "next/server";
import { getAuthInfo } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { generatePuzzle, MIN_DIGITS, MAX_DIGITS, type HintLevel } from "@/lib/puzzle/engine";
import { gameConfig } from "@/lib/env";
import { getChallengeSource, getCustomSource, getDailyPuzzle, type SourcePuzzle } from "@/lib/server/sourcePuzzle";
import { todayKey } from "@/lib/daily";
import { expireStaleGames } from "@/lib/server/playTtl";
import { guestName } from "@/lib/guestName";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** 이미 만들어진 판(같은 request_id)을 처음 응답과 같은 모양으로 돌려준다 */
async function existingGame(admin: ReturnType<typeof createAdminClient>, userId: string, requestId: string) {
  const { data } = await admin
    .from("games")
    .select("id, digit_count, difficulty, hint_level, hints, extra_hints_used")
    .eq("user_id", userId)
    .eq("request_id", requestId)
    .maybeSingle<{ id: string; digit_count: number; difficulty: string; hint_level: HintLevel; hints: { text: string }[]; extra_hints_used: number }>();
  if (!data) return null;
  return NextResponse.json({
    gameId: data.id,
    digitCount: data.digit_count,
    difficulty: data.difficulty,
    hintLevel: data.hint_level,
    hints: data.hints.map((h) => h.text),
    minimumRequired: data.hints.length - data.extra_hints_used,
    adjustedToMinimum: false,
  });
}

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

  // 같은 문제 풀기: 오늘의 퍼즐(daily) 또는 친구 도전(challengeOf = 친구가 푼 판)
  const wantsDaily = body?.daily === true;
  const challengeOf = typeof body?.challengeOf === "string" && UUID.test(body.challengeOf) ? body.challengeOf : null;
  // 문제 만들기로 만든 문제
  const customId = typeof body?.customId === "string" && UUID.test(body.customId) ? body.customId : null;
  let digitCount = Number(body?.digitCount);
  let requestedHintCount = Number(body?.hintCount);
  let nickname = typeof body?.nickname === "string" && body.nickname.trim()
    ? body.nickname.trim().slice(0, 20)
    : null;
  const admin = createAdminClient();
  // 하루 넘게 손대지 않은 판은 먼저 끝난 것으로 (같은 문제 다시 풀기·이어하기 판단 전에)
  const expiring = expireStaleGames(admin, userId);

  // 계정 이름을 정한 Google 사용자는 항상 그 이름으로 기록된다 (판마다 다른 닉네임 불가)
  let username: string | null = null;
  if (!auth.isAnonymous) {
    const { data } = await admin.from("profiles").select("username").eq("id", userId).maybeSingle<{ username: string | null }>();
    username = data?.username ?? null;
    if (username) nickname = username;
  } else {
    // 게스트는 기록이 계정에 남지 않으므로 이름을 받지 않고 guest+번호로
    nickname = guestName(userId);
  }
  // 이지/하드 모드는 없앴다: 풀이 중에는 칸별 정답 여부를 알려주지 않고, 다 풀면 복기로 보여준다
  const difficulty = "hard";
  // 힌트 양 = 개수 + 난이도 (적음: 최소·어려움 / 적당함: 무난 / 많음: 넉넉·쉬움) — engine의 HintLevel 참고
  let hintAmount: HintLevel = body?.hintAmount === "normal" || body?.hintAmount === "many" ? body.hintAmount : "few";

  let source: SourcePuzzle | null = null;
  let dailyDay: string | null = null;
  if (wantsDaily || challengeOf || customId) {
    if (customId) {
      const c = await getCustomSource(admin, customId);
      if (c && c.creatorId === userId) return NextResponse.json({ error: "내가 만든 문제는 풀 수 없어요. 친구에게 링크를 보내 보세요." }, { status: 403 });
      source = c;
    } else if (wantsDaily) {
      dailyDay = todayKey();
      source = await getDailyPuzzle(admin, dailyDay);
    } else {
      const c = await getChallengeSource(admin, challengeOf!);
      source = c;
      // 오늘의 퍼즐을 친구에게서 받았으면 그것도 오늘의 퍼즐로 센다 (당일만)
      if (c?.dailyDay && c.dailyDay === todayKey()) dailyDay = c.dailyDay;
    }
    if (!source) return NextResponse.json({ error: customId ? "없는 문제예요." : wantsDaily ? "오늘의 퍼즐을 준비하지 못했어요." : "도전할 기록을 찾을 수 없어요." }, { status: 404 });
    digitCount = source.digitCount;
    requestedHintCount = 1;
    hintAmount = source.hintLevel;

    // 같은 문제는 한 사람이 한 판만: 이미 있으면 그 판을 알려준다 (진행 중이면 이어서, 끝났으면 결과)
    let prev = admin.from("games").select("id, status, score").eq("user_id", userId).neq("status", "abandoned").limit(1);
    prev = customId ? prev.eq("custom_id", customId) : dailyDay ? prev.eq("daily_day", dailyDay) : prev.eq("challenge_of", challengeOf!);
    await expiring;
    const { data: had } = await prev;
    if (had?.length) {
      return NextResponse.json(
        { error: had[0].status === "won" ? "이미 푼 문제예요." : "풀던 판이 있어요.", existingGameId: had[0].id, existingStatus: had[0].status },
        { status: 409 }
      );
    }
  }
  // 같은 시작 요청이 두 번 와도(더블 클릭·재전송) 판을 하나만 만들기 위한 키 (클라이언트가 누를 때마다 새로 만든다)
  const requestId = typeof body?.requestId === "string" && UUID.test(body.requestId) ? body.requestId : null;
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

  if (requestId) {
    const again = await existingGame(admin, userId, requestId);
    if (again) return again;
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

  const { answer, hints, remainingPool, minimumRequired } = source
    ? { answer: source.answer, hints: source.hints, remainingPool: source.remainingPool, minimumRequired: source.hints.length }
    : generatePuzzle(digitCount, requestedHintCount, undefined, hintAmount);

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
    request_id: requestId,
    ...(dailyDay ? { daily_day: dailyDay } : {}),
    ...(challengeOf ? { challenge_of: challengeOf } : {}),
    ...(customId ? { custom_id: customId } : {}),
  };
  const { data: game, error } = await admin.from("games").insert(row).select("id").single();
  // 같은 request_id가 동시에 들어와 먼저 만들어진 판이 있으면 그 판을 돌려준다
  if (error?.code === "23505" && requestId) {
    const again = await existingGame(admin, userId, requestId);
    if (again) return again;
  }

  // 오늘의 퍼즐을 동시에 두 번 시작한 경우 (한 사람 하루 한 판)
  if (error?.code === "23505" && (dailyDay || customId)) {
    return NextResponse.json({ error: "풀던 판이 있어요." }, { status: 409 });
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
    dailyDay,
    challengeOf,
    customId,
  });
}
