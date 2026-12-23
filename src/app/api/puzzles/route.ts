import { getAuthInfo } from "@/lib/supabase/server";
import { guestName } from "@/lib/guestName";
import { createAdminClient } from "@/lib/supabase/admin";
import { jsonError, jsonNoStore } from "@/lib/server/http";
import { generatePuzzle, type HintLevel } from "@/lib/puzzle/engine";
import { parseSecret, validateCustom } from "@/lib/customPuzzle";
import { puzzleStats } from "@/lib/server/puzzleStats";
import { buildCustomVariant } from "@/lib/server/customVariant";
import { isKind } from "@/lib/server/variantGames";
import type { NextRequest } from "next/server";

type Row = { id: string; title: string; creator_name: string; digit_count: number; hint_level: string; hints: unknown[] | null; created_at: string; kind?: string; puzzle?: { hints?: unknown[] } | null };
const SORTS = ["popular", "new", "hard", "easy"] as const;

/**
 * 문제 게시판: 공개 문제 목록. ?sort=popular|new|hard|easy &digits=4 &q=제목 &page=1 (20개씩)
 * 인기 = 좋아요×3 + 도전 수, 어려운 = 성공률 낮은 순(도전 있는 문제 먼저)
 */
export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams;
  const sort = (SORTS as readonly string[]).includes(sp.get("sort") ?? "") ? (sp.get("sort") as (typeof SORTS)[number]) : "popular";
  const digits = Number(sp.get("digits"));
  const q = sp.get("q")?.trim().slice(0, 40);
  const page = Math.max(1, Math.min(50, Number(sp.get("page")) || 1));
  const auth = await getAuthInfo();
  // 게시판·문제 보기도 로그인(게스트 포함)한 사람만
  if (!auth) return jsonError("로그인이 필요합니다.", 401);
  const admin = createAdminClient();

  const kindFilter = sp.get("kind");
  const run = (cols: string, withKind: boolean) => {
    let query = admin.from("custom_puzzles").select(cols).eq("is_public", true).eq("hidden", false).order("created_at", { ascending: false }).limit(500);
    if (withKind && kindFilter && kindFilter !== "all") query = query.eq("kind", kindFilter);
    if (digits >= 3 && digits <= 8) query = query.eq("digit_count", digits);
    if (q) query = query.ilike("title", `%${q.replace(/[%_\\]/g, (c) => `\\${c}`)}%`);
    return query.returns<Row[]>();
  };
  const base = "id, title, creator_name, digit_count, hint_level, hints, created_at";
  let { data, error } = await run(`${base}, kind, puzzle`, true);
  // 0016 전: 숫자 추리만
  if (error?.code === "42703") ({ data, error } = kindFilter && kindFilter !== "all" && kindFilter !== "number" ? { data: [] as Row[], error: null } : await run(base, false));
  if (error) return jsonError(error.code === "42703" ? "문제 게시판을 준비 중이에요." : "불러오지 못했어요.", 503);

  const stats = await puzzleStats(admin, (data ?? []).map((p) => p.id), auth?.userId);
  const items = (data ?? []).map((p) => {
    const s = stats.get(p.id)!;
    return {
      id: p.id,
      title: p.title,
      creatorName: p.creator_name,
      digitCount: p.digit_count,
      hintLevel: p.hint_level,
      kind: p.kind ?? "number",
      hintCount: p.hints?.length ?? p.puzzle?.hints?.length ?? 0,
      createdAt: p.created_at,
      players: s.players,
      solved: s.solved,
      likes: s.likes,
      liked: s.liked,
      myStatus: s.myStatus,
      solveRate: s.players ? s.solved / s.players : null,
    };
  });
  const rate = (x: (typeof items)[number]) => x.solveRate ?? -1;
  if (sort === "popular") items.sort((a, b) => b.likes * 3 + b.players - (a.likes * 3 + a.players) || b.createdAt.localeCompare(a.createdAt));
  if (sort === "hard") items.sort((a, b) => (a.solveRate === null ? 1 : 0) - (b.solveRate === null ? 1 : 0) || rate(a) - rate(b) || b.players - a.players);
  if (sort === "easy") items.sort((a, b) => (a.solveRate === null ? 1 : 0) - (b.solveRate === null ? 1 : 0) || rate(b) - rate(a) || b.players - a.players);
  const PER = 20;
  return jsonNoStore({ items: items.slice((page - 1) * PER, page * PER), total: items.length, page, pages: Math.max(1, Math.ceil(items.length / PER)) });
}

// 도배 방지: 한 사람이 1시간에 10문제까지
const WINDOW_MS = 60 * 60_000;
const MAX_PER_WINDOW = 10;

/**
 * 문제 만들기: { secret: "7044", hintLevel, title, message?, nickname? }
 * 서버가 그 정답 하나로만 추론되는 힌트를 만들어 저장하고 id를 돌려준다. 정답·힌트는 응답에 넣지 않는다.
 */
export async function POST(request: Request) {
  const [auth, body] = await Promise.all([getAuthInfo(), request.json().catch(() => null)]);
  if (!auth) return jsonError("로그인이 필요합니다.", 401);

  const kind = body?.kind === undefined || body?.kind === "number" ? "number" : body.kind;
  if (kind !== "number" && !isKind(kind)) return jsonError("없는 퍼즐 종류예요.", 400);
  const secret = kind === "number" ? parseSecret(typeof body?.secret === "string" ? body.secret : "") : { digits: [] as number[] };
  if ("error" in secret) return jsonError(secret.error, 400);
  const title = typeof body?.title === "string" ? body.title : "";
  const message = typeof body?.message === "string" ? body.message : "";
  const invalid = validateCustom({ title, message });
  if (invalid) return jsonError(invalid, 400);
  const isPublic = body?.isPublic === true;
  const level: HintLevel = body?.hintLevel === "few" || body?.hintLevel === "many" ? body.hintLevel : "normal";

  const admin = createAdminClient();
  const since = new Date(Date.now() - WINDOW_MS).toISOString();
  const [{ count, error: countError }, { data: profile }] = await Promise.all([
    admin.from("custom_puzzles").select("id", { count: "exact", head: true }).eq("creator_id", auth.userId).gte("created_at", since),
    admin.from("profiles").select("username, nickname").eq("id", auth.userId).maybeSingle<{ username: string | null; nickname: string | null }>(),
  ]);
  if (countError) return jsonError("문제 만들기를 준비 중이에요.", 503);
  if ((count ?? 0) >= MAX_PER_WINDOW) return jsonError("문제를 너무 많이 만들었어요. 잠시 후 다시 해 주세요.", 429);
  const name = auth.isAnonymous ? guestName(auth.userId) : profile?.username ?? (typeof body?.nickname === "string" && body.nickname.trim() ? body.nickname.trim().slice(0, 20) : profile?.nickname ?? "익명");

  if (kind !== "number") {
    const built = buildCustomVariant(kind, (body?.answer ?? {}) as Record<string, unknown>);
    if ("error" in built) return jsonError(built.error, 422);
    const { data, error } = await admin
      .from("custom_puzzles")
      .insert({
        creator_id: auth.userId,
        creator_name: name,
        title: title.trim(),
        message: message.trim() || null,
        kind,
        digit_count: built.size,
        hint_level: built.level,
        puzzle: built.puzzle,
        secret: built.secret,
        ...(isPublic ? { is_public: true } : {}),
      })
      .select("id")
      .single<{ id: string }>();
    if (error?.code === "42703") return jsonError("새 퍼즐 문제 만들기를 준비 중이에요.", 503);
    if (error || !data) return jsonError("문제를 저장하지 못했어요.", 500);
    return jsonNoStore({ id: data.id, hintCount: built.puzzle.hints.length }, { status: 201 });
  }

  let p;
  try {
    p = generatePuzzle(secret.digits.length, 1, 1200, level, secret.digits);
  } catch {
    return jsonError("이 숫자로는 힌트만으로 풀리는 문제를 만들지 못했어요. 다른 숫자로 해 보세요.", 422);
  }

  const { data, error } = await admin
    .from("custom_puzzles")
    .insert({
      creator_id: auth.userId,
      creator_name: name,
      title: title.trim(),
      message: message.trim() || null,
      digit_count: secret.digits.length,
      hint_level: level,
      answer: p.answer,
      hints: p.hints,
      remaining_pool: p.remainingPool,
      ...(isPublic ? { is_public: true } : {}),
    })
    .select("id")
    .single<{ id: string }>();
  if (error || !data) return jsonError("문제를 저장하지 못했어요.", 500);
  return jsonNoStore({ id: data.id, hintCount: p.hints.length }, { status: 201 });
}
