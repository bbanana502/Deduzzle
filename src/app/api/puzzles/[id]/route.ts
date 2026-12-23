import { getAuthInfo } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getAdmin } from "@/lib/server/admin";
import { jsonError, jsonNoStore } from "@/lib/server/http";
import { puzzleStats } from "@/lib/server/puzzleStats";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
type P = { is_public?: boolean; id: string; creator_id: string; creator_name: string; title: string; message: string | null; digit_count: number; hint_level: string; hidden: boolean; created_at: string; hints: unknown[] | null; kind?: string; puzzle?: { hints?: unknown[] } | null };
type G = { id: string; user_id: string; nickname: string; status: string; score: number | null; wrong_guesses: number; created_at: string; finished_at: string | null };

/** 만든 문제 정보 + 푼 사람 순위 (정답·힌트 내용은 내보내지 않는다) */
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!UUID.test(id)) return jsonError("없는 문제예요.", 404);
  const auth = await getAuthInfo();
  // 게시판·문제 보기도 로그인(게스트 포함)한 사람만
  if (!auth) return jsonError("로그인이 필요합니다.", 401);
  const admin = createAdminClient();
  const load = (cols: string) => admin.from("custom_puzzles").select(cols).eq("id", id).maybeSingle<P>();
  const base = "id, creator_id, creator_name, title, message, digit_count, hint_level, hidden, created_at, hints";
  let { data: p, error } = await load(`${base}, is_public, kind, puzzle`);
  if (error?.code === "42703") ({ data: p, error } = await load(`${base}, is_public`));
  if (error?.code === "42703") ({ data: p, error } = await load(base));
  const kind = p?.kind ?? "number";
  if (error) return jsonError("문제 만들기를 준비 중이에요.", 503);
  if (!p || p.hidden) return jsonError("없는 문제예요.", 404);

  // 숫자 추리는 games, 새 퍼즐 종류는 variant_games (오답 수 = wrongs 길이)
  const rows: G[] =
    kind === "number"
      ? ((await admin.from("games").select("id, user_id, nickname, status, score, wrong_guesses, created_at, finished_at").eq("custom_id", id).neq("status", "abandoned").limit(1000).returns<G[]>()).data ?? [])
      : ((await admin.from("variant_games").select("id, user_id, nickname, status, score, wrongs, created_at, finished_at").eq("custom_id", id).neq("status", "abandoned").limit(1000).returns<(Omit<G, "wrong_guesses"> & { wrongs: unknown[] })[]>()).data ?? []).map(({ wrongs, ...g }) => ({ ...g, wrong_guesses: wrongs.length }));
  const won = rows
    .filter((g) => g.status === "won" && g.finished_at)
    .map((g) => ({ gameId: g.id, nickname: g.nickname, score: Number(g.score), timeMs: Date.parse(g.finished_at!) - Date.parse(g.created_at), attempts: g.wrong_guesses + 1, isMe: !!auth && g.user_id === auth.userId }))
    .sort((a, b) => b.score - a.score || a.timeMs - b.timeMs);
  const mine = auth ? rows.find((g) => g.user_id === auth.userId) : undefined;
  const st = (await puzzleStats(admin, [id], auth?.userId).catch(() => null))?.get(id);

  return jsonNoStore({
    id: p.id,
    title: p.title,
    message: p.message,
    creatorName: p.creator_name,
    digitCount: p.digit_count,
    hintLevel: p.hint_level,
    kind,
    hintCount: p.hints?.length ?? p.puzzle?.hints?.length ?? 0,
    createdAt: p.created_at,
    isCreator: !!auth && auth.userId === p.creator_id,
    isPublic: !!p.is_public,
    likes: st?.likes ?? 0,
    liked: st?.liked ?? false,
    players: rows.length,
    solved: won.length,
    top: won.slice(0, 20).map((w, i) => ({ ...w, rank: i + 1 })),
    me: mine ? { gameId: mine.id, status: mine.status, score: mine.score === null ? null : Number(mine.score) } : null,
  });
}

/** 만든 사람이 게시판 공개·비공개 바꾸기 ({ isPublic }) */
export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [auth, body] = await Promise.all([getAuthInfo(), request.json().catch(() => null)]);
  if (!auth) return jsonError("로그인이 필요합니다.", 401);
  if (typeof body?.isPublic !== "boolean") return jsonError("바꿀 내용이 없어요.", 400);
  const { data, error } = await createAdminClient().from("custom_puzzles").update({ is_public: body.isPublic }).eq("id", id).eq("creator_id", auth.userId).select("id");
  if (error) return jsonError("바꾸지 못했어요.", 500);
  if (!data?.length) return jsonError("바꿀 수 없는 문제예요.", 404);
  return jsonNoStore({ isPublic: body.isPublic });
}

/** 만든 사람(또는 관리자)이 문제 지우기. 이미 푼 기록은 남고 문제 연결만 끊긴다 */
export async function DELETE(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [auth, adminUser] = await Promise.all([getAuthInfo(), getAdmin()]);
  if (!auth && !adminUser) return jsonError("로그인이 필요합니다.", 401);
  const admin = createAdminClient();
  let q = admin.from("custom_puzzles").delete().eq("id", id);
  if (!adminUser) q = q.eq("creator_id", auth!.userId);
  const { data, error } = await q.select("id");
  if (error) return jsonError("지우지 못했어요.", 500);
  if (!data?.length) return jsonError("지울 수 없는 문제예요.", 404);
  return jsonNoStore({ removed: true });
}
