"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ApiError, startVariant } from "@/lib/api";
import { ensureSession } from "@/lib/supabase/ensureSession";
import { useAuthUser } from "@/lib/supabase/auth";
import { useAccount } from "@/lib/useAccount";
import { playerName } from "@/lib/guestName";
import { GuestNameNote } from "../account/GuestNameNote";
import { useSubmitLock } from "@/lib/hooks/useSubmitLock";
import { Icon } from "../icons/Icon";


/** 만든 문제(새 퍼즐 종류) 풀기 시작 → /play/<종류>?game=<판> */
export function VariantStart({ customId, kind, label }: { customId: string; kind: string; label: string }) {
  const router = useRouter();
  const user = useAuthUser();
  const { me } = useAccount(user);
  const [error, setError] = useState<string | null>(null);
  const { pending, run } = useSubmitLock();
  const username = me?.username ?? null;

  const go = () =>
    run(async () => {
      setError(null);
      try {
        await ensureSession();
        const g = await startVariant({ customId, nickname: playerName(user, username) ?? undefined });
        router.push(`/play/${kind}?game=${g.id}`);
      } catch (e) {
        const existing = e instanceof ApiError ? (e.body as { existingGameId?: string } | null)?.existingGameId : undefined;
        if (existing) return router.push(`/play/${kind}?game=${existing}`);
        setError(e instanceof Error ? e.message : "시작하지 못했어요.");
      }
    });

  return (
    <div className="flex flex-col gap-2">
      <GuestNameNote user={user} compact />
      <button type="button" disabled={pending} onClick={go} className="inline-flex h-14 items-center justify-center gap-2 rounded-2xl bg-sage-600 text-lg font-bold text-white shadow-sm transition hover:bg-sage-500 disabled:opacity-60">
        {pending ? "준비 중..." : label}
        {!pending && <Icon name="arrowRight" className="h-5 w-5" />}
      </button>
      {error && <p className="text-sm text-clay-600">{error}</p>}
    </div>
  );
}
