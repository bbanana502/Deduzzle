import { getAuthInfo } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { jsonError, jsonNoStore } from "@/lib/server/http";

/** 3명이 신고하면 게시판에서 자동으로 숨긴다 (관리자가 확인 후 되돌릴 수 있음) */
const AUTO_HIDE = 3;

/** 문제 신고 ({ reason? }). 한 사람 한 번 */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [auth, body] = await Promise.all([getAuthInfo(), request.json().catch(() => null)]);
  if (!auth) return jsonError("로그인이 필요합니다.", 401);
  const admin = createAdminClient();
  const { data: p } = await admin.from("custom_puzzles").select("creator_id, hidden").eq("id", id).maybeSingle<{ creator_id: string; hidden: boolean }>();
  if (!p || p.hidden) return jsonError("없는 문제예요.", 404);
  if (p.creator_id === auth.userId) return jsonError("내 문제는 신고할 수 없어요.", 403);
  const reason = typeof body?.reason === "string" ? body.reason.trim().slice(0, 200) || null : null;
  const { error } = await admin.from("puzzle_reports").upsert({ puzzle_id: id, user_id: auth.userId, reason }, { onConflict: "puzzle_id,user_id", ignoreDuplicates: true });
  if (error) return jsonError("신고하지 못했어요.", 500);
  const { count } = await admin.from("puzzle_reports").select("user_id", { count: "exact", head: true }).eq("puzzle_id", id);
  if ((count ?? 0) >= AUTO_HIDE) await admin.from("custom_puzzles").update({ hidden: true }).eq("id", id);
  return jsonNoStore({ reported: true });
}
