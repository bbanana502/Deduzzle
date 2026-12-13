import { getAuthInfo } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { isInquiryCategory, validateInquiry, type Inquiry } from "@/lib/inquiry";
import { jsonError, jsonNoStore } from "@/lib/server/http";

const COLUMNS = "id, category, message, status, reply, replied_at, created_at";
/** 10분에 3건까지 */
const WINDOW_MS = 10 * 60 * 1000;
const MAX_PER_WINDOW = 3;

/** 내가 보낸 문의와 답변 (최근 20건) */
export async function GET() {
  const auth = await getAuthInfo();
  if (!auth) return jsonNoStore({ inquiries: [] });
  const { data, error } = await createAdminClient()
    .from("inquiries")
    .select(COLUMNS)
    .eq("user_id", auth.userId)
    .order("created_at", { ascending: false })
    .limit(20)
    .returns<Inquiry[]>();
  if (error) return jsonError("문의 내역을 불러오지 못했어요.", 500);
  return jsonNoStore({ inquiries: data ?? [] });
}

/** 문의 보내기 (게스트도 가능, 답변은 이 브라우저의 문의 내역 또는 이메일로) */
export async function POST(request: Request) {
  const [auth, body] = await Promise.all([getAuthInfo(), request.json().catch(() => null)]);
  if (!auth) return jsonError("로그인이 필요합니다.", 401);

  const message = typeof body?.message === "string" ? body.message : "";
  const email = typeof body?.email === "string" ? body.email : "";
  const category = isInquiryCategory(body?.category) ? body.category : "other";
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
    })
    .select(COLUMNS)
    .single<Inquiry>();
  if (error || !data) return jsonError("문의를 보내지 못했어요.", 500);
  return jsonNoStore({ inquiry: data }, { status: 201 });
}
