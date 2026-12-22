import type { NextRequest } from "next/server";
import { getAuthInfo } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { jsonNoStore } from "@/lib/server/http";
import { isKind, isLevel } from "@/lib/server/variantGames";

type Row = { id: string; user_id: string; nickname: string; score: number; created_at: string; finished_at: string; wrongs: number[] };

/** 종류·난이도별 순위 (사람마다 가장 좋은 기록 하나, 점수 높은 순 → 빠른 순). 만든 문제 판은 빼고 */
export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams;
  const kind = sp.get("kind");
  const level = sp.get("level");
  if (!isKind(kind) || !isLevel(level)) return jsonNoStore({ top: [], me: null });
  const auth = await getAuthInfo();
  const { data } = await createAdminClient()
    .from("variant_games")
    .select("id, user_id, nickname, score, created_at, finished_at, wrongs")
    .eq("kind", kind)
    .eq("level", level)
    .eq("status", "won")
    .eq("hidden", false)
    .is("custom_id", null)
    .order("score", { ascending: false })
    .limit(2000)
    .returns<Row[]>();
  const best = new Map<string, Row>();
  for (const r of data ?? []) if (!best.has(r.user_id)) best.set(r.user_id, r);
  const ranked = [...best.values()]
    .map((r) => ({ userId: r.user_id, nickname: r.nickname, score: Number(r.score), timeMs: Date.parse(r.finished_at) - Date.parse(r.created_at), attempts: r.wrongs.length + 1 }))
    .sort((a, b) => b.score - a.score || a.timeMs - b.timeMs)
    .map((r, i) => ({ ...r, rank: i + 1, isMe: !!auth && r.userId === auth.userId }));
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const strip = ({ userId: _u, ...r }: (typeof ranked)[number]) => r;
  return jsonNoStore({ top: ranked.slice(0, 20).map(strip), me: (() => { const m = ranked.find((r) => r.isMe); return m ? strip(m) : null; })(), players: ranked.length });
}
