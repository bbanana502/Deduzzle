"use client";

import { useCallback, useEffect, useState } from "react";
import { fetchMe, type MeResponse } from "@/lib/api";
import type { AuthUser } from "@/lib/supabase/auth";

/**
 * 내 계정 상태 (/api/me). 로그인 사용자가 바뀌면 다시 읽는다.
 * undefined = 아직 확인 중, null = 확인 실패(네트워크 등)
 */
export function useAccount(user: AuthUser | null | undefined) {
  const [me, setMe] = useState<MeResponse | null | undefined>(undefined);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (user === undefined) return;
    let alive = true;
    fetchMe()
      .then((r) => alive && setMe(r))
      .catch(() => alive && setMe(null));
    return () => {
      alive = false;
    };
  }, [user?.id, user?.isAnonymous, user, tick]);

  const refresh = useCallback(() => setTick((t) => t + 1), []);
  return { me, refresh, setMe };
}
