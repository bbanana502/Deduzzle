import { createClient } from "./client";

/**
 * 쓸 수 있는 로그인 세션을 보장한다. 없으면 게스트(익명) 세션을 새로 만든다.
 * 브라우저 쿠키에 세션이 남아 있어도 서버에서 그 사용자가 지워졌을 수 있으므로(DB 초기화 등)
 * getUser()로 Auth 서버에 한 번 확인하고, 없는 사용자면 정리한 뒤 새로 만든다.
 * Supabase 대시보드에서 Anonymous Sign-ins를 켜둬야 동작한다.
 */
export async function ensureSession() {
  const supabase = createClient();
  const { data } = await supabase.auth.getSession();
  if (data.session) {
    const { error } = await supabase.auth.getUser();
    if (!error) return data.session;
    await supabase.auth.signOut({ scope: "local" });
  }

  const { data: signInData, error } = await supabase.auth.signInAnonymously();
  if (error) throw error;
  return signInData.session;
}
