import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * 무료 Supabase는 한동안 요청이 없으면 일시정지된다.
 * Vercel Cron(vercel.json)이 하루 한 번 불러 가벼운 조회로 깨어 있게 한다.
 * CRON_SECRET이 설정돼 있으면 Vercel Cron이 보내는 Bearer 토큰만 받는다.
 */
export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (secret && request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ ok: false }, { status: 401 });
  }
  const { error } = await createAdminClient().from("games").select("id", { count: "exact", head: true }).limit(1);
  return NextResponse.json({ ok: !error }, { status: error ? 500 : 200, headers: { "Cache-Control": "no-store" } });
}
