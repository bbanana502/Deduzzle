import { NextRequest, NextResponse } from "next/server";
import { getAuthInfo } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { relationOf, type Relation } from "@/lib/server/friends";
import { computeStats, escapeLike, GAME_COLUMNS, GAME_COLUMNS_LEGACY, toRecord } from "@/lib/account";

const PAGE = 20;
const STATS_SCAN = 2000;

/**
 * 공개 프로필: 계정 이름, 가입일, 통계, 게임 기록(최신순, ?before=시각 으로 다음 페이지).
 * 정답·힌트 내용은 내보내지 않는다. 본인이 보면 진행 중이던 게임도 함께 보인다.
 */
export async function GET(request: NextRequest, { params }: { params: Promise<{ username: string }> }) {
  const { username } = await params;
  const before = request.nextUrl.searchParams.get("before");
  const admin = createAdminClient();

  const [auth, { data: profile, error }] = await Promise.all([
    getAuthInfo(),
    admin
      .from("profiles")
      .select("id, username, created_at")
      .ilike("username", escapeLike(decodeURIComponent(username)))
      .maybeSingle<{ id: string; username: string; created_at: string }>(),
  ]);
  if (error?.code === "42703") return NextResponse.json({ error: "계정 기능 준비 중이에요." }, { status: 503 });
  if (!profile) return NextResponse.json({ error: "없는 계정이에요." }, { status: 404 });

  const isMe = auth?.userId === profile.id;
  // 친구 관계 (로그인한 Google 계정이 남의 프로필을 볼 때만). 0015 전이면 null
  const friend: Relation | null = auth && !auth.isAnonymous && !isMe && !before ? await relationOf(admin, auth.userId, profile.id).catch(() => null) : null;

  // hint_level 칸이 없는 DB(마이그레이션 전)면 그 칸 없이 다시 읽는다
  const load = async (cols: string) => {
    let history = admin.from("games").select(cols).eq("user_id", profile.id).order("created_at", { ascending: false }).limit(PAGE + 1);
    if (!isMe) history = history.eq("status", "won");
    if (before) history = history.lt("created_at", before);
    return Promise.all([
      history,
      before ? Promise.resolve({ data: null, error: null }) : admin.from("games").select(cols).eq("user_id", profile.id).order("created_at", { ascending: false }).limit(STATS_SCAN),
    ]);
  };
  let [pageRes, statsRes] = await load(GAME_COLUMNS);
  if (pageRes.error?.code === "42703") [pageRes, statsRes] = await load(GAME_COLUMNS_LEGACY);
  const page = pageRes.data as unknown as Parameters<typeof toRecord>[0][] | null;
  const statsRows = statsRes.data as unknown as Parameters<typeof toRecord>[0][] | null;

  const rows = (page ?? []).map(toRecord);
  const games = rows.slice(0, PAGE);
  return NextResponse.json(
    {
      username: profile.username,
      joinedAt: profile.created_at,
      isMe,
      friend,
      stats: statsRows ? computeStats(statsRows.map(toRecord)) : undefined,
      games,
      nextBefore: rows.length > PAGE ? games[games.length - 1].created_at : null,
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}
