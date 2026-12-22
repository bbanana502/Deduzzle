import type { NextRequest } from "next/server";
import { after } from "next/server";
import { inquiryMail } from "@/lib/inquiryMail";
import { notifyAdmin } from "@/lib/server/notify";
import { getAuthInfo } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { INQUIRY_BOARD_PAGE_SIZE, isInquiryCategory, toBoardInquiry, validateInquiry, type InquiryRow } from "@/lib/inquiry";
import { jsonError, jsonNoStore } from "@/lib/server/http";

/** 게시판으로 내보낼 때도 이 컬럼만 읽는다 (email은 아예 읽지 않는다) */
const COLUMNS = "id, user_id, nickname, category, message, status, reply, replied_at, is_private, created_at";
/** 10분에 3건까지 */
const WINDOW_MS = 10 * 60 * 1000;
const MAX_PER_WINDOW = 3;

/**
 * 문의 게시판 (최신순 20건씩, ?before=<created_at>로 다음 쪽, ?mine=1이면 내 글만).
 * 남의 비밀글은 toBoardInquiry가 닉네임·내용·답변을 지운 뒤에 내보낸다.
 */
export async function GET(request: NextRequest) {
  const auth = await getAuthInfo();
  const viewerId = auth?.userId ?? null;
  const params = request.nextUrl.searchParams;
  const mine = params.get("mine") === "1";
  if (mine && !viewerId) return jsonNoStore({ inquiries: [], nextCursor: null });

  let query = createAdminClient()
    .from("inquiries")
    .select(COLUMNS)
    .order("created_at", { ascending: false })
    .limit(INQUIRY_BOARD_PAGE_SIZE + 1);
  if (mine && viewerId) query = query.eq("user_id", viewerId);
  const before = params.get("before");
  if (before && !Number.isNaN(Date.parse(before))) query = query.lt("created_at", before);

  const { data, error } = await query.returns<InquiryRow[]>();
  if (error) return jsonError("문의 게시판을 불러오지 못했어요.", 500);
  const rows = data ?? [];
  const page = rows.slice(0, INQUIRY_BOARD_PAGE_SIZE);
  return jsonNoStore({
    inquiries: page.map((row) => toBoardInquiry(row, viewerId)),
    nextCursor: rows.length > INQUIRY_BOARD_PAGE_SIZE ? page[page.length - 1].created_at : null,
  });
}

/** 문의 올리기 ({ category, message, email?, isPrivate }). 게스트도 가능 */
export async function POST(request: Request) {
  const [auth, body] = await Promise.all([getAuthInfo(), request.json().catch(() => null)]);
  if (!auth) return jsonError("로그인이 필요합니다.", 401);

  const message = typeof body?.message === "string" ? body.message : "";
  const email = typeof body?.email === "string" ? body.email : "";
  const category = isInquiryCategory(body?.category) ? body.category : "other";
  const isPrivate = body?.isPrivate === true;
  const invalid = validateInquiry({ message, email });
  if (invalid) return jsonError(invalid, 400);

  const admin = createAdminClient();
  const since = new Date(Date.now() - WINDOW_MS).toISOString();
  const [{ count }, { data: profile }] = await Promise.all([
    admin.from("inquiries").select("id", { count: "exact", head: true }).eq("user_id", auth.userId).gte("created_at", since),
    admin.from("profiles").select("nickname, username").eq("id", auth.userId).maybeSingle<{ nickname: string | null; username: string | null }>(),
  ]);
  if ((count ?? 0) >= MAX_PER_WINDOW) return jsonError("문의를 너무 자주 보냈어요.\n잠시 후 다시 시도해 주세요.", 429);

  const { data, error } = await admin
    .from("inquiries")
    .insert({
      user_id: auth.userId,
      nickname: profile?.username ?? profile?.nickname ?? null,
      email: email.trim() || null,
      category,
      message: message.trim(),
      is_private: isPrivate,
    })
    .select(COLUMNS)
    .single<InquiryRow>();
  if (error || !data) return jsonError("문의를 보내지 못했어요.", 500);

  // 관리자에게 메일 알림 (응답을 보낸 뒤에 보낸다: 메일이 느리거나 실패해도 문의 접수에는 영향 없음)
  const origin = process.env.NEXT_PUBLIC_SITE_URL || new URL(request.url).origin;
  after(() =>
    notifyAdmin({
      ...inquiryMail({
        category: data.category,
        nickname: data.nickname,
        message: data.message,
        isPrivate: data.is_private,
        replyTo: email.trim() || null,
        adminUrl: `${origin}/admin/inquiries`,
      }),
      replyTo: email.trim() || null,
    })
  );
  return jsonNoStore({ inquiry: toBoardInquiry(data, auth.userId) }, { status: 201 });
}
