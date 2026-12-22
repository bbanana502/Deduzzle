import type { NextRequest } from "next/server";
import { after } from "next/server";
import { inquiryMail } from "@/lib/inquiryMail";
import { notifyAdmin } from "@/lib/server/notify";
import { getAuthInfo } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { INQUIRY_BOARD_PAGE_SIZE, cleanSearch, isInquiryCategory, toBoardInquiry, validateInquiry, type InquiryRow } from "@/lib/inquiry";
import { MAX_ATTACHMENTS, isOwnAttachmentPath } from "@/lib/attachments";
import { jsonError, jsonNoStore } from "@/lib/server/http";

/** 게시판으로 내보낼 때도 이 컬럼만 읽는다 (email은 아예 읽지 않는다) */
const BASE_COLUMNS = "id, user_id, nickname, category, message, status, reply, replied_at, is_private, created_at";
const COLUMNS = `${BASE_COLUMNS}, game_id, attachments`;
/** 10분에 3건까지 */
const WINDOW_MS = 10 * 60 * 1000;
const MAX_PER_WINDOW = 3;

/**
 * 문의 게시판 (20건씩, ?offset= 으로 다음 쪽).
 * - mine=1: 내 글만
 * - q: 제목·본문 검색. 남의 비밀글은 내용으로 찾을 수 없다 (검색 결과로 비밀글 내용이 드러나지 않게)
 * - visibility: all | public | private,  category, status: open | answered | closed,  sort: new | old
 * 남의 비밀글은 toBoardInquiry가 제목·닉네임·내용·답변을 지운 뒤에 내보낸다.
 */
export async function GET(request: NextRequest) {
  const auth = await getAuthInfo();
  const viewerId = auth?.userId ?? null;
  const params = request.nextUrl.searchParams;
  const mine = params.get("mine") === "1";
  if (mine && !viewerId) return jsonNoStore({ inquiries: [], nextOffset: null });

  const q = cleanSearch(params.get("q"));
  const visibility = params.get("visibility");
  const category = params.get("category");
  const status = params.get("status");
  const oldest = params.get("sort") === "old";
  const offset = Math.max(0, Math.min(10_000, Number(params.get("offset")) || 0));

  // title(0008)·game_id·attachments(0007) 칸이 없으면 빼고 다시 읽는다
  const load = (cols: string, withTitle: boolean) => {
    let query = createAdminClient()
      .from("inquiries")
      .select(cols)
      .order("created_at", { ascending: oldest })
      .range(offset, offset + INQUIRY_BOARD_PAGE_SIZE);
    if (mine && viewerId) query = query.eq("user_id", viewerId);
    if (visibility === "public") query = query.eq("is_private", false);
    if (visibility === "private") query = query.eq("is_private", true);
    if (isInquiryCategory(category)) query = query.eq("category", category);
    if (status === "open") query = query.eq("status", "open");
    if (status === "answered") query = query.in("status", ["answered", "closed"]);
    if (q) {
      // 검색은 내용을 볼 수 있는 글에서만: 공개글 + 내 비밀글
      query = viewerId ? query.or(`is_private.eq.false,user_id.eq.${viewerId}`) : query.eq("is_private", false);
      query = query.or(withTitle ? `title.ilike.%${q}%,message.ilike.%${q}%` : `message.ilike.%${q}%`);
    }
    return query.returns<InquiryRow[]>();
  };
  let { data, error } = await load(`${COLUMNS}, title`, true);
  if (error?.code === "42703") ({ data, error } = await load(COLUMNS, false));
  if (error?.code === "42703") ({ data, error } = await load(BASE_COLUMNS, false));
  if (error) return jsonError("문의 게시판을 불러오지 못했어요.", 500);
  const rows = data ?? [];
  const page = rows.slice(0, INQUIRY_BOARD_PAGE_SIZE);
  return jsonNoStore({
    inquiries: page.map((row) => toBoardInquiry(row, viewerId)),
    nextOffset: rows.length > INQUIRY_BOARD_PAGE_SIZE ? offset + INQUIRY_BOARD_PAGE_SIZE : null,
  });
}

export async function POST(request: Request) {
  const [auth, body] = await Promise.all([getAuthInfo(), request.json().catch(() => null)]);
  if (!auth) return jsonError("로그인이 필요합니다.", 401);

  const message = typeof body?.message === "string" ? body.message : "";
  const title = typeof body?.title === "string" ? body.title : "";
  const email = typeof body?.email === "string" ? body.email : "";
  const category = isInquiryCategory(body?.category) ? body.category : "other";
  const isPrivate = body?.isPrivate === true;
  const gameId = typeof body?.gameId === "string" ? body.gameId : null;
  const attachments: unknown[] = Array.isArray(body?.attachments) ? body.attachments : [];
  if (attachments.length > MAX_ATTACHMENTS) return jsonError(`사진은 ${MAX_ATTACHMENTS}장까지 붙일 수 있어요.`, 400);
  if (!attachments.every((p) => isOwnAttachmentPath(p, auth.userId))) return jsonError("사진을 다시 올려 주세요.", 400);
  const invalid = validateInquiry({ title, message, email });
  if (invalid) return jsonError(invalid, 400);

  const admin = createAdminClient();
  const since = new Date(Date.now() - WINDOW_MS).toISOString();
  const [{ count }, { data: profile }] = await Promise.all([
    admin.from("inquiries").select("id", { count: "exact", head: true }).eq("user_id", auth.userId).gte("created_at", since),
    admin.from("profiles").select("nickname, username").eq("id", auth.userId).maybeSingle<{ nickname: string | null; username: string | null }>(),
  ]);
  if ((count ?? 0) >= MAX_PER_WINDOW) return jsonError("문의를 너무 자주 보냈어요.\n잠시 후 다시 시도해 주세요.", 429);
  if (gameId) {
    const { data: game } = await admin.from("games").select("user_id").eq("id", gameId).maybeSingle<{ user_id: string }>();
    if (!game || game.user_id !== auth.userId) return jsonError("내 게임 기록만 붙일 수 있어요.", 400);
  }
  const extra = gameId || attachments.length ? { game_id: gameId, attachments: attachments as string[] } : {};

  const insert = (withTitle: boolean) =>
    admin
      .from("inquiries")
      .insert({
        user_id: auth.userId,
        nickname: profile?.username ?? profile?.nickname ?? null,
        email: email.trim() || null,
        category,
        message: message.trim(),
        is_private: isPrivate,
        ...(withTitle ? { title: title.trim() } : {}),
        ...extra,
      })
      .select(`${gameId || attachments.length ? COLUMNS : BASE_COLUMNS}${withTitle ? ", title" : ""}`)
      .single<InquiryRow>();
  let { data, error } = await insert(true);
  // title 칸(0008 마이그레이션)이 아직 없으면 제목 없이 저장
  if (error?.code === "PGRST204" || error?.code === "42703") ({ data, error } = await insert(false));
  if (error || !data) return jsonError("문의를 보내지 못했어요.", 500);

  // 관리자에게 메일 알림 (응답을 보낸 뒤에 보낸다: 메일이 느리거나 실패해도 문의 접수에는 영향 없음)
  const origin = process.env.NEXT_PUBLIC_SITE_URL || new URL(request.url).origin;
  after(() =>
    notifyAdmin({
      ...inquiryMail({
        category: data.category,
        nickname: data.nickname,
        message: data.message,
        title: title.trim(),
        isPrivate: data.is_private,
        replyTo: email.trim() || null,
        adminUrl: `${origin}/admin/inquiries`,
        gameUrl: gameId ? `${origin}/g/${gameId}` : null,
        photoCount: attachments.length,
      }),
      replyTo: email.trim() || null,
    })
  );
  return jsonNoStore({ inquiry: toBoardInquiry(data, auth.userId) }, { status: 201 });
}
