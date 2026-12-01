"use client";

import { useEffect, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { supabasePublicConfig } from "@/lib/env";
import { createClient } from "./client";

export type AuthUser = {
  id: string;
  isAnonymous: boolean;
  name: string | null;
  email: string | null;
  avatarUrl: string | null;
};

function toAuthUser(user: User | null): AuthUser | null {
  if (!user) return null;
  // 게스트 계정에 Google을 "연결"한 경우 user_metadata는 비어 있고 Google 정보는 identities 쪽에만 있다
  const google = user.identities?.find((i) => i.provider === "google")?.identity_data ?? {};
  const meta = { ...google, ...(user.user_metadata ?? {}) };
  return {
    id: user.id,
    isAnonymous: Boolean(user.is_anonymous),
    name: (meta.full_name as string) ?? (meta.name as string) ?? null,
    email: user.email ?? (meta.email as string) ?? null,
    avatarUrl: (meta.avatar_url as string) ?? (meta.picture as string) ?? null,
  };
}

/** 현재 로그인 사용자 (익명 포함). 로그인 상태가 바뀌면 자동으로 갱신된다. undefined = 아직 확인 중 */
export function useAuthUser() {
  const [user, setUser] = useState<AuthUser | null | undefined>(undefined);

  useEffect(() => {
    const supabase = createClient();
    supabase.auth.getSession().then(({ data }) => setUser(toAuthUser(data.session?.user ?? null)));
    const { data } = supabase.auth.onAuthStateChange((_event, session) => setUser(toAuthUser(session?.user ?? null)));
    return () => data.subscription.unsubscribe();
  }, []);

  return user;
}

/** Supabase에서 Google provider가 아직 꺼져 있을 때 */
export class GoogleLoginUnavailable extends Error {}

/**
 * Supabase Auth 설정에서 Google provider가 켜져 있는지 확인한다.
 * 꺼진 상태로 OAuth를 시작하면 Supabase의 JSON 오류 페이지로 튕기므로 미리 막는다.
 * 대시보드에서 켜는 즉시 반영된다(재배포 불필요).
 */
async function googleEnabled() {
  const { url, anonKey } = supabasePublicConfig();
  try {
    const res = await fetch(`${url}/auth/v1/settings`, { headers: { apikey: anonKey } });
    const json = (await res.json()) as { external?: { google?: boolean } };
    return Boolean(json.external?.google);
  } catch {
    return true; // 확인 자체가 실패하면 막지 않고 시도한다
  }
}

function redirectTo() {
  return `${window.location.origin}/auth/callback`;
}

/**
 * 로그인 후 돌아갈 앱 안 경로를 쿠키로 넘긴다 (없으면 /play).
 * 리다이렉트 주소에 쿼리를 붙이면 Supabase의 허용 주소 목록과 어긋날 수 있어서 쿠키를 쓴다.
 */
function rememberNext(next?: string) {
  document.cookie = next
    ? `deduzzle_next=${encodeURIComponent(next)}; path=/; max-age=600; samesite=lax`
    : "deduzzle_next=; path=/; max-age=0";
}

/**
 * Google로 로그인.
 * 익명으로 플레이 중이면 그 계정에 Google을 "연결"해서 기존 기록·랭킹이 그대로 이어진다.
 * (Supabase Auth 설정에서 Manual linking 을 켜야 함. 꺼져 있으면 일반 로그인으로 대체)
 * selectAccount: 이미 로그인한 Google 계정이 있어도 계정 고르는 화면을 띄운다 (계정 바꾸기용)
 */
export async function signInWithGoogle({ forceSignIn = false, selectAccount = false, next }: { forceSignIn?: boolean; selectAccount?: boolean; next?: string } = {}) {
  if (!(await googleEnabled())) throw new GoogleLoginUnavailable();
  rememberNext(next);
  const supabase = createClient();
  const { data } = await supabase.auth.getSession();
  const anonymous = data.session?.user.is_anonymous;

  const queryParams = selectAccount ? { prompt: "select_account" } : undefined;

  if (anonymous && !forceSignIn && !selectAccount) {
    const { error } = await supabase.auth.linkIdentity({ provider: "google", options: { redirectTo: redirectTo() } });
    if (!error) return;
  }

  const { error } = await supabase.auth.signInWithOAuth({ provider: "google", options: { redirectTo: redirectTo(), queryParams } });
  if (error) throw error;
}

/** 이 브라우저에서만 로그아웃 (다른 기기의 로그인은 그대로) */
export async function signOut() {
  await createClient().auth.signOut({ scope: "local" });
}
