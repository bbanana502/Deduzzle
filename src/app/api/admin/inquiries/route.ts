import type { NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireAdminApi } from "@/lib/server/admin";
import { jsonError, jsonNoStore } from "@/lib/server/http";
import type { AdminInquiry } from "@/lib/inquiry";

/** 문의 목록 (?status=open|answered|closed|all, 최신순 100건) */
export async function GET(request: NextRequest) {
  const { denied } = await requireAdminApi();
  if (denied) return denied;

  const status = request.nextUrl.searchParams.get("status");
  let query = createAdminClient()
    .from("inquiries")
    .select("id, nickname, email, category, message, status, reply, replied_at, is_private, created_at, updated_at")
    .order("created_at", { ascending: false })
    .limit(100);
  if (status === "open" || status === "answered" || status === "closed") query = query.eq("status", status);

  const { data, error } = await query.returns<AdminInquiry[]>();
  if (error) return jsonError("문의를 불러오지 못했어요.", 500);
  return jsonNoStore({ inquiries: data ?? [] });
}
