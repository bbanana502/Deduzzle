import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { supabasePublicConfig } from "@/lib/env";

/** 요청자의 로그인 세션을 읽기 위한 서버용 클라이언트 (anon key, RLS 적용됨). */
export async function createClient() {
  const cookieStore = await cookies();
  const { url, anonKey } = supabasePublicConfig();

  return createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options)
          );
        } catch {
          // Server Component에서 호출된 경우 쿠키를 쓸 수 없음 — proxy가 세션 갱신을 대신 처리한다.
        }
      },
    },
  });
}

/**
 * 요청자의 user id를 반환한다. getUser()는 매번 Auth 서버를 왕복하지만 getClaims()는
 * 비대칭 서명 키를 쓰는 프로젝트에서 JWT를 로컬 검증하므로 훨씬 빠르다.
 * (대칭 키 프로젝트면 내부적으로 Auth 서버 검증으로 폴백한다.)
 */
export async function getUserId(): Promise<string | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();
  if (error || !data?.claims?.sub) return null;
  return data.claims.sub;
}

/** 요청자의 user id와 게스트(익명) 여부. 성적표처럼 로그인 종류에 따라 응답이 달라질 때 쓴다. */
export async function getAuthInfo(): Promise<{ userId: string; isAnonymous: boolean } | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();
  if (error || !data?.claims?.sub) return null;
  return { userId: data.claims.sub, isAnonymous: Boolean(data.claims.is_anonymous) };
}
