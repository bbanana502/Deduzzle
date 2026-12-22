import type { NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireAdminApi } from "@/lib/server/admin";
import { jsonError, jsonNoStore } from "@/lib/server/http";
import type { AdminInquiry } from "@/lib/inquiry";
import { ATTACHMENT_BUCKET } from "@/lib/attachments";

/** 문의 목록 (?status=open|answered|closed|all, 최신순 100건) */
export async function GET(request: NextRequest) {
  const { denied } = await requireAdminApi();
  if (denied) return denied;

  const status = request.nextUrl.searchParams.get("status");
  const admin = createAdminClient();
  const base = "id, nickname, email, category, message, status, reply, replied_at, is_private, created_at, updated_at";
  // game_id·attachments 칸(0007 마이그레이션)이 없으면 빼고 다시 읽는다
  const load = (cols: string) => {
    let query = admin.from("inquiries").select(cols).order("created_at", { ascending: false }).limit(100);
    // 예전 "해결됨"(closed)은 답변 완료로 본다
    if (status === "open") query = query.eq("status", "open");
    if (status === "answered") query = query.in("status", ["answered", "closed"]);
    return query.returns<(Omit<AdminInquiry, "attachment_urls"> & { attachments?: string[] })[]>();
  };
  // title(0008)·game_id·attachments(0007) 칸이 없으면 빼고 다시 읽는다
  let { data, error } = await load(`${base}, game_id, attachments, title`);
  if (error?.code === "42703") ({ data, error } = await load(`${base}, game_id, attachments`));
  if (error?.code === "42703") ({ data, error } = await load(base));
  if (error) return jsonError("문의를 불러오지 못했어요.", 500);

  // 사진은 비공개 보관함에 있으므로 1시간 동안만 열리는 서명 주소를 만든다
  const paths = (data ?? []).flatMap((r) => r.attachments ?? []);
  const signed = new Map<string, string>();
  if (paths.length) {
    const { data: urls } = await admin.storage.from(ATTACHMENT_BUCKET).createSignedUrls(paths, 3600);
    for (const u of urls ?? []) if (u.path && u.signedUrl) signed.set(u.path, u.signedUrl);
  }
  const inquiries: AdminInquiry[] = (data ?? []).map(({ attachments, ...r }) => ({
    ...r,
    attachment_urls: (attachments ?? []).map((p) => signed.get(p)).filter((u): u is string => !!u),
  }));
  // 탭에 보여줄 상태별 개수
  const count = (st?: string) => {
    let q = admin.from("inquiries").select("id", { count: "exact", head: true });
    if (st) q = q.eq("status", st);
    return q.then((r) => r.count ?? 0);
  };
  const [open, all] = await Promise.all([count("open"), count()]);
  return jsonNoStore({
    inquiries: inquiries.map((q) => ({ ...q, status: (q.status as string) === "open" ? "open" : "answered" })),
    counts: { open, answered: all - open, all },
  });
}
