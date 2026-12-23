import { getUserId } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { parseBoard } from "@/lib/game/board";
import { jsonError, jsonNoStore } from "@/lib/server/http";
import { ttlCutoff } from "@/lib/server/playTtl";

type Params = { params: Promise<{ id: string }> };

/** 본문이 이보다 크면 읽지 않는다 (메모 4000자 + 보드 여유) */
const MAX_BODY_BYTES = 32 * 1024;

/**
 * 보드 자동 저장. 입력·메모가 바뀔 때마다(잠깐 모아서) 그리고 페이지를 떠날 때(sendBeacon, POST) 불린다.
 * 내 판이고 아직 진행 중일 때만 저장된다.
 */
export async function PUT(request: Request, { params }: Params) {
  const { id } = await params;
  const [userId, text] = await Promise.all([getUserId(), request.text().catch(() => "")]);
  if (!userId) return jsonError("로그인이 필요합니다.", 401);
  if (text.length > MAX_BODY_BYTES) return jsonError("저장할 내용이 너무 커요.", 413);

  let raw: unknown = null;
  try {
    raw = JSON.parse(text);
  } catch {
    /* 아래에서 거절 */
  }
  const digitCount = Array.isArray((raw as { guess?: unknown })?.guess) ? (raw as { guess: unknown[] }).guess.length : 0;
  const board = parseBoard(raw, digitCount);
  if (!board) return jsonError("저장할 내용이 올바르지 않아요.", 400);

  const cut = ttlCutoff();
  // 소유자·진행 중·자릿수가 맞을 때만 갱신 (조회 없이 조건부 업데이트 한 번)
  const { data, error } = await createAdminClient()
    .from("games")
    .update({ board, board_saved_at: new Date().toISOString() })
    .eq("id", id)
    .eq("user_id", userId)
    .eq("status", "playing")
    .eq("digit_count", digitCount)
    // 하루 넘게 손대지 않은 판은 저장으로 되살리지 않는다 (시작 또는 마지막 저장이 유효 시간 안일 때만)
    .or(`created_at.gte.${cut},board_saved_at.gte.${cut}`)
    .select("board_saved_at")
    .maybeSingle<{ board_saved_at: string }>();
  if (error) return jsonError("저장하지 못했어요.", 500);
  if (!data) return jsonError("이미 끝났거나 없는 게임이에요.", 404);
  return jsonNoStore({ savedAt: data.board_saved_at });
}

/** navigator.sendBeacon은 POST만 보낼 수 있다 */
export const POST = PUT;

/** 이어하기 목록에서 지우기: 기록은 남기고 이어하기 대상에서만 뺀다 */
export async function DELETE(_request: Request, { params }: Params) {
  const { id } = await params;
  const userId = await getUserId();
  if (!userId) return jsonError("로그인이 필요합니다.", 401);
  const { error } = await createAdminClient()
    .from("games")
    .update({ status: "abandoned", board: null })
    .eq("id", id)
    .eq("user_id", userId)
    .eq("status", "playing");
  if (error) return jsonError("지우지 못했어요.", 500);
  return new Response(null, { status: 204 });
}
