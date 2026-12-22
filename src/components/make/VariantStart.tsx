"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ApiError, startVariant } from "@/lib/api";
import { ensureSession } from "@/lib/supabase/ensureSession";
import { useAuthUser } from "@/lib/supabase/auth";
import { useAccount } from "@/lib/useAccount";
import { useSubmitLock } from "@/lib/hooks/useSubmitLock";
import { Icon } from "../icons/Icon";

const NICK_KEY = "deduzzle:nickname";

/** 만든 문제(새 퍼즐 종류) 풀기 시작 → /play/<종류>?game=<판> */
export function VariantStart({ customId, kind, label }: { customId: string; kind: string; label: string }) {
  const router = useRouter();
  const user = useAuthUser();
  const { me } = useAccount(user);
  const [nick, setNick] = useState("");
  const [error, setError] = useState<string | null>(null);
  const { pending, run } = useSubmitLock();
  useEffect(() => {
    try {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setNick(localStorage.getItem(NICK_KEY) ?? "");
    } catch {}
  }, []);
  const username = me?.username ?? null;

  const go = () =>
    run(async () => {
      setError(null);
      try {
        await ensureSession();
        if (!username && nick.trim()) localStorage.setItem(NICK_KEY, nick.trim());
        const g = await startVariant({ customId, nickname: username ?? (nick.trim() || undefined) });
        router.push(`/play/${kind}?game=${g.id}`);
      } catch (e) {
        const existing = e instanceof ApiError ? (e.body as { existingGameId?: string } | null)?.existingGameId : undefined;
        if (existing) return router.push(`/play/${kind}?game=${existing}`);
        setError(e instanceof Error ? e.message : "시작하지 못했어요.");
      }
    });

  return (
    <div className="flex flex-col gap-2">
      {user !== undefined && !username && (
        <input value={nick} onChange={(e) => setNick(e.target.value)} maxLength={20} placeholder="닉네임 (순위에 보여요)" aria-label="닉네임" className="h-12 rounded-2xl border-2 border-ink-200 bg-paper px-4 text-[15px] focus:border-sage-500 focus:outline-none dark:border-ink-700 dark:bg-ink-950" />
      )}
      <button type="button" disabled={pending} onClick={go} className="inline-flex h-14 items-center justify-center gap-2 rounded-2xl bg-sage-600 text-lg font-bold text-white shadow-sm transition hover:bg-sage-500 disabled:opacity-60">
        {pending ? "준비 중..." : label}
        {!pending && <Icon name="arrowRight" className="h-5 w-5" />}
      </button>
      {error && <p className="text-sm text-clay-600">{error}</p>}
    </div>
  );
}
