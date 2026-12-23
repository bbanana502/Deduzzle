import "server-only";
import type { createAdminClient } from "@/lib/supabase/admin";

type Admin = ReturnType<typeof createAdminClient>;

/** 진행 중인 판의 유효 시간: 마지막으로 손댄 뒤(보드 저장·시작) 이만큼 지나면 끝난 판(abandoned)으로 본다 */
export const PLAY_TTL_MS = 24 * 60 * 60 * 1000;
export const EXPIRED_MESSAGE = "하루 넘게 손대지 않아서 끝난 판이에요. 새로 시작해 주세요.";

export const ttlCutoff = () => new Date(Date.now() - PLAY_TTL_MS).toISOString();

/** 마지막 활동(보드 저장 또는 시작)이 유효 시간을 넘었는지 */
export function isExpired(g: { created_at: string; board_saved_at?: string | null }) {
  const last = Math.max(Date.parse(g.created_at), g.board_saved_at ? Date.parse(g.board_saved_at) : 0);
  return Date.now() - last > PLAY_TTL_MS;
}

/** 숫자 추리 판 하나를 만료 처리 (이어하기·점수 대상에서 뺀다) */
export async function expireGame(admin: Admin, id: string) {
  await admin.from("games").update({ status: "abandoned", board: null }).eq("id", id).eq("status", "playing");
}

/** 이 사람의 오래된 진행 중 판을 모두 정리 (숫자 추리 + 새 퍼즐 종류). 실패해도 흐름은 막지 않는다 */
export async function expireStaleGames(admin: Admin, userId: string) {
  const cut = ttlCutoff();
  await Promise.all([
    admin
      .from("games")
      .update({ status: "abandoned", board: null })
      .eq("user_id", userId)
      .eq("status", "playing")
      .lt("created_at", cut)
      .or(`board_saved_at.is.null,board_saved_at.lt.${cut}`),
    admin
      .from("variant_games")
      .update({ status: "abandoned", finished_at: new Date().toISOString() })
      .eq("user_id", userId)
      .eq("status", "playing")
      .lt("created_at", cut),
  ]).catch(() => {});
}
