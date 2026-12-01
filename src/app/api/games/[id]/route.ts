import { NextResponse } from "next/server";
import { getUserId } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * 저장된 게임이 서버에 아직 살아 있는지 확인한다 (이어하기 카드용).
 * DB를 비웠거나 다른 계정의 게임이면 404 → 브라우저의 저장본을 지운다.
 */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [userId, { data: game }] = await Promise.all([
    getUserId(),
    createAdminClient().from("games").select("user_id, status").eq("id", id).maybeSingle<{ user_id: string; status: string }>(),
  ]);
  if (!userId) return NextResponse.json({ error: "로그인이 필요합니다." }, { status: 401 });
  if (!game || game.user_id !== userId) return NextResponse.json({ error: "게임을 찾을 수 없습니다." }, { status: 404 });
  return NextResponse.json({ playing: game.status === "playing" });
}
