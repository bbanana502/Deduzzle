import { createServerClient } from "@supabase/ssr";
import { type NextRequest, NextResponse } from "next/server";
import { isSupabaseConfigured, supabasePublicConfig } from "@/lib/env";

export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });

  // Supabase 연결 전(.env.local 미설정) 로컬 개발에서도 앱이 죽지 않도록 가드
  if (!isSupabaseConfigured()) {
    return response;
  }

  const { url, anonKey } = supabasePublicConfig();
  const supabase = createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options)
        );
      },
    },
  });

  // 세션 토큰을 최신 상태로 갱신 (만료된 익명 세션 자동 리프레시).
  // getClaims는 JWT를 로컬 검증하므로 getUser처럼 매 요청 Auth 서버를 왕복하지 않는다.
  await supabase.auth.getClaims();

  return response;
}

export const config = {
  // API 라우트는 각자 인증을 검사(및 쿠키 갱신)하므로 proxy에서 제외해 중복 왕복을 없앤다.
  matcher: ["/((?!api/|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"],
};
