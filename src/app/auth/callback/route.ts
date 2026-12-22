import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * Google OAuth 리다이렉트 도착지. PKCE code를 세션 쿠키로 바꾼 뒤 홈으로 보낸다.
 * 익명 계정에 Google을 연결(linkIdentity)하려다 이미 다른 계정에 묶인 Google이면
 * error_code=identity_already_exists 로 돌아오므로, 홈에서 그 계정으로 그냥 로그인하게 한다.
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get("code");
  const errorCode = searchParams.get("error_code");
  // 돌아갈 곳(로그인 버튼이 쿠키로 남김)은 앱 안 경로만 허용 (//evil.com 같은 외부 주소 차단)
  const raw = request.cookies.get("deduzzle_next")?.value;
  const nextParam = raw ? decodeURIComponent(raw) : null;
  const next = nextParam && /^\/(?!\/)[\w\-/]*$/.test(nextParam) ? nextParam : "/play";

  if (errorCode === "identity_already_exists") {
    return NextResponse.redirect(`${origin}/?login=existing`);
  }

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    // 로그인하면 바로 게임 화면으로 (처음 화면은 / 에서 언제든 볼 수 있음)
    if (!error) {
      // 계정 이름을 아직 안 정했으면 로그인 직후 바로 계정 만들기로 (다 만들면 원래 가려던 곳으로)
      let dest = next;
      const { data: claims } = await supabase.auth.getClaims();
      const uid = claims?.claims?.sub;
      // 관리자 로그인(/admin...)으로 돌아가는 길이면 게임용 계정 이름 만들기를 건너뛴다
      if (uid && !claims.claims.is_anonymous && !next.startsWith("/admin")) {
        const { data: profile, error: pErr } = await createAdminClient()
          .from("profiles")
          .select("username")
          .eq("id", uid)
          .maybeSingle<{ username: string | null }>();
        if (!pErr && !profile?.username) dest = `/me?next=${encodeURIComponent(next)}`;
      }
      const res = NextResponse.redirect(`${origin}${dest}`);
      res.cookies.delete("deduzzle_next");
      return res;
    }
  }

  return NextResponse.redirect(`${origin}/?login=failed`);
}
