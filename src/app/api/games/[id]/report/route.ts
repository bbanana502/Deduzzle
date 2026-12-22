import { NextResponse } from "next/server";
import { getAuthInfo } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

type WonGame = { id: string; user_id: string; digit_count: number; score: number; status: string; finished_at: string; hint_level?: string };

/**
 * 성적표 데이터. 로그인 종류에 따라 내용이 다르다.
 * - 공통: 이번 판의 자릿수별 랭킹 순위
 * - Google 로그인: 누적 기록(푼 퍼즐 수, 최고·평균 점수, 개인 최고 기록 여부) + 인증 번호
 * - 게스트: 누적 기록 없음 (기기·브라우저가 바뀌면 이어지지 않는 임시 계정이라)
 */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const auth = await getAuthInfo();
  if (!auth) return NextResponse.json({ error: "로그인이 필요합니다." }, { status: 401 });

  const admin = createAdminClient();
  // hint_level 칸이 없는 DB(마이그레이션 전)면 그 칸 없이
  const first = await admin
    .from("games")
    .select("id, user_id, digit_count, score, status, finished_at, hint_level")
    .eq("id", id)
    .maybeSingle<WonGame>();
  let game = first.data;
  const gErr = first.error;
  const levelSupported = gErr?.code !== "42703";
  if (!levelSupported) {
    ({ data: game } = await admin.from("games").select("id, user_id, digit_count, score, status, finished_at").eq("id", id).maybeSingle<WonGame>());
  }

  if (!game || game.user_id !== auth.userId) {
    return NextResponse.json({ error: "게임을 찾을 수 없습니다." }, { status: 404 });
  }
  if (game.status !== "won") {
    return NextResponse.json({ error: "아직 끝나지 않은 게임입니다." }, { status: 400 });
  }

  // 같은 자릿수 · 같은 힌트 양끼리의 순위
  const same = () => {
    let q = admin.from("games").select("id", { count: "exact", head: true }).eq("status", "won").eq("hidden", false).eq("digit_count", game.digit_count);
    if (levelSupported && game.hint_level) q = q.eq("hint_level", game.hint_level);
    return q;
  };
  const [{ count: better }, { count: total }] = await Promise.all([same().gt("score", game.score), same()]);
  const rank = { position: (better ?? 0) + 1, total: total ?? 1 };

  if (auth.isAnonymous) {
    return NextResponse.json({ account: "guest", rank });
  }

  const { data: mine } = await admin.from("games").select("id, score").eq("user_id", auth.userId).eq("status", "won");
  const scores = (mine ?? []).map((g) => Number(g.score));
  const others = (mine ?? []).filter((g) => g.id !== game.id).map((g) => Number(g.score));
  const previousBest = others.length ? Math.max(...others) : null;

  return NextResponse.json({
    account: "google",
    rank,
    stats: {
      solved: scores.length,
      best: scores.length ? Math.max(...scores) : game.score,
      average: scores.length ? Math.round((scores.reduce((a, b) => a + b, 0) / scores.length) * 100) / 100 : game.score,
      newBest: previousBest === null || game.score > previousBest,
    },
    verifyCode: game.id.replace(/-/g, "").slice(0, 8).toUpperCase(),
  });
}
