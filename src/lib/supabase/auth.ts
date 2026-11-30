"use client";

import { useEffect, useState } from "react";
import type { User } from "@supabase/supabase-js";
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
  const meta = user.user_metadata ?? {};
  return {
    id: user.id,
    isAnonymous: Boolean(user.is_anonymous),
    name: (meta.full_name as string) ?? (meta.name as string) ?? null,
    email: user.email ?? null,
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

function redirectTo() {
  return `${window.location.origin}/auth/callback`;
}

/**
 * Google로 로그인.
 * 익명으로 플레이 중이면 그 계정에 Google을 "연결"해서 기존 기록·랭킹이 그대로 이어진다.
 * (Supabase Auth 설정에서 Manual linking 을 켜야 함. 꺼져 있으면 일반 로그인으로 대체)
 */
export async function signInWithGoogle({ forceSignIn = false } = {}) {
  const supabase = createClient();
  const { data } = await supabase.auth.getSession();
  const anonymous = data.session?.user.is_anonymous;

  if (anonymous && !forceSignIn) {
    const { error } = await supabase.auth.linkIdentity({ provider: "google", options: { redirectTo: redirectTo() } });
    if (!error) return;
  }

  const { error } = await supabase.auth.signInWithOAuth({ provider: "google", options: { redirectTo: redirectTo() } });
  if (error) throw error;
}

export async function signOut() {
  await createClient().auth.signOut();
}
