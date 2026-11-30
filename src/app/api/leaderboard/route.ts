import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { MIN_DIGITS, MAX_DIGITS } from "@/lib/puzzle/engine";
import { gameConfig } from "@/lib/env";

export async function GET(request: NextRequest) {
  const digitCountParam = request.nextUrl.searchParams.get("digitCount");
  const digitCount = digitCountParam === null ? null : Number(digitCountParam);

  if (
    digitCount !== null &&
    (!Number.isInteger(digitCount) || digitCount < MIN_DIGITS || digitCount > MAX_DIGITS)
  ) {
    return NextResponse.json({ error: "잘못된 자릿수입니다." }, { status: 400 });
  }

  let query = createAdminClient()
    .from("games")
    .select("nickname, digit_count, score, finished_at")
    .eq("status", "won")
    .order("score", { ascending: false })
    .limit(gameConfig.leaderboardLimit);

  if (digitCount !== null) {
    query = query.eq("digit_count", digitCount);
  }

  const { data, error } = await query;
  if (error) {
    return NextResponse.json({ error: "랭킹 조회에 실패했습니다." }, { status: 500 });
  }

  // 랭킹은 모두에게 같은 공개 데이터라 CDN(Vercel Edge)에 잠깐 캐시해 DB 부하와 응답 시간을 줄인다.
  const ttl = gameConfig.leaderboardCacheSeconds;
  return NextResponse.json(
    { entries: data },
    {
      headers: {
        "Cache-Control": ttl > 0
          ? `public, s-maxage=${ttl}, stale-while-revalidate=${ttl * 4}`
          : "no-store",
      },
    }
  );
}
