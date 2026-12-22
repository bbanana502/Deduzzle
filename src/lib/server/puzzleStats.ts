import "server-only";
import type { createAdminClient } from "@/lib/supabase/admin";

type Admin = ReturnType<typeof createAdminClient>;
export type PuzzleStats = { players: number; solved: number; likes: number; reports: number; liked: boolean; myStatus: string | null };

/** 문제 여러 개의 도전·성공·좋아요·신고 수 (+ 내가 좋아요했는지, 내 풀이 상태) */
export async function puzzleStats(admin: Admin, ids: string[], userId?: string | null): Promise<Map<string, PuzzleStats>> {
  const out = new Map<string, PuzzleStats>(ids.map((id) => [id, { players: 0, solved: 0, likes: 0, reports: 0, liked: false, myStatus: null }]));
  if (!ids.length) return out;
  const [{ data: classic }, { data: variant }, { data: likes }, { data: reports }] = await Promise.all([
    admin.from("games").select("custom_id, user_id, status").in("custom_id", ids).neq("status", "abandoned").limit(20000),
    // 새 퍼즐 종류로 만든 문제의 판 (0016 전이면 빈 목록)
    admin.from("variant_games").select("custom_id, user_id, status").in("custom_id", ids).neq("status", "abandoned").limit(20000),
    admin.from("puzzle_likes").select("puzzle_id, user_id").in("puzzle_id", ids).limit(20000),
    admin.from("puzzle_reports").select("puzzle_id").in("puzzle_id", ids).limit(20000),
  ]);
  for (const g of [...(classic ?? []), ...(variant ?? [])]) {
    const s = out.get(g.custom_id)!;
    s.players++;
    if (g.status === "won") s.solved++;
    if (userId && g.user_id === userId) s.myStatus = g.status;
  }
  for (const l of likes ?? []) {
    const s = out.get(l.puzzle_id)!;
    s.likes++;
    if (userId && l.user_id === userId) s.liked = true;
  }
  for (const r of reports ?? []) out.get(r.puzzle_id)!.reports++;
  return out;
}
