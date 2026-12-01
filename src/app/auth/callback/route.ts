import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

/**
 * Google OAuth 리다이렉트 도착지. PKCE code를 세션 쿠키로 바꾼 뒤 홈으로 보낸다.
 * 익명 계정에 Google을 연결(linkIdentity)하려다 이미 다른 계정에 묶인 Google이면
 * error_code=identity_already_exists 로 돌아오므로, 홈에서 그 계정으로 그냥 로그인하게 한다.
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get("code");
  const errorCode = searchParams.get("error_code");

  if (errorCode === "identity_already_exists") {
    return NextResponse.redirect(`${origin}/?login=existing`);
  }

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    // 로그인하면 바로 게임 화면으로 (처음 화면은 / 에서 언제든 볼 수 있음)
    if (!error) return NextResponse.redirect(`${origin}/play`);
  }

  return NextResponse.redirect(`${origin}/?login=failed`);
}
