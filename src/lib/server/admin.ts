import "server-only";
import { cache } from "react";
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { jsonError } from "./http";
import { adminFromCookie, adminPasswordEnabled } from "./adminPassword";

export type AdminUser = { userId: string; email: string | null };

/**
 * 요청자가 관리자인지 서버에서 확인한다.
 * 비밀번호가 설정돼 있으면 adminPassword.ts 의 이메일·비밀번호 로그인만 인정한다.
 * 설정이 없으면 Google 계정 권한을 두 단계로 본다:
 * 1. 로그인 토큰(JWT)의 서명을 검증하고(getClaims) 토큰 안의 app_metadata.role 이 "admin" 인지 본다.
 *    app_metadata는 사용자가 스스로 바꿀 수 없어서(service_role 전용) 토큰만으로 위조할 수 없다.
 * 2. 토큰은 최대 1시간 유효하므로, 권한을 뺏었을 때 바로 막히도록 DB(auth.users)의 최신 값과 한 번 더 맞춘다.
 * 게스트(익명) 계정은 무조건 관리자가 아니다.
 */
// cache: 한 요청 안에서 페이지·메타데이터가 함께 불러도 확인은 한 번만
export const getAdmin = cache(async (): Promise<AdminUser | null> => {
  // 관리자 비밀번호가 설정돼 있으면 이메일·비밀번호 로그인만 인정한다 (게임의 Google 계정 권한만으로는 못 들어옴)
  if (adminPasswordEnabled()) {
    const a = await adminFromCookie();
    return a ? { userId: "admin", email: a.email } : null;
  }

  // 비밀번호가 설정되지 않은 환경(로컬 등)에서만: Google 계정의 app_metadata.role

  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (error || !claims?.sub || claims.is_anonymous) return null;
  if ((claims.app_metadata as { role?: string } | undefined)?.role !== "admin") return null;

  const { data: fresh, error: userError } = await createAdminClient().auth.admin.getUserById(claims.sub);
  if (userError || fresh.user?.app_metadata?.role !== "admin") return null;
  return { userId: claims.sub, email: fresh.user.email ?? null };
});

/**
 * 관리자 API 라우트 맨 앞에서 호출한다.
 * 관리자가 아니면 응답(401/403)을, 관리자면 사용자 정보를 돌려준다.
 */
export async function requireAdminApi(): Promise<{ admin: AdminUser; denied?: never } | { admin?: never; denied: Response }> {
  const admin = await getAdmin();
  if (admin) return { admin };
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  return { denied: data?.claims?.sub ? jsonError("권한이 없습니다.", 403) : jsonError("관리자 로그인이 필요합니다.", 401) };
}

/**
 * 관리자 페이지(서버 컴포넌트)에서 호출한다. 관리자가 아니면 404로 보여서 페이지가 있는지조차 알 수 없게 한다.
 * 레이아웃이 아니라 각 페이지에서 부른다 (레이아웃은 페이지 사이 이동 때 다시 실행되지 않는다).
 */
export async function requireAdminPage(): Promise<AdminUser> {
  const admin = await getAdmin();
  // 관리자 아니면 로그인 화면으로 (비밀번호 로그인을 쓰지 않으면 예전처럼 404)
  if (!admin) {
    if (adminPasswordEnabled()) redirect("/admin/login");
    notFound();
  }
  return admin;
}

/** 관리자 페이지 제목: 관리자가 아니면 404 화면의 제목에도 "관리자"가 드러나지 않게 */
export async function adminMetadata(title: string): Promise<Metadata> {
  const robots = { index: false, follow: false };
  return (await getAdmin()) ? { title: `${title} · Deduzzle`, robots } : { robots };
}
