"use client";

import { createBrowserClient } from "@supabase/ssr";
import { supabasePublicConfig } from "@/lib/env";

export function createClient() {
  const { url, anonKey } = supabasePublicConfig();
  // createBrowserClient는 브라우저에서 싱글턴을 반환하므로 여러 번 호출해도 비용이 없다.
  return createBrowserClient(url, anonKey);
}
