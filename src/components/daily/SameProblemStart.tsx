"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ApiError } from "@/lib/api";
import { useAuthUser } from "@/lib/supabase/auth";
import { useAccount } from "@/lib/useAccount";
import { useStartGame } from "@/lib/hooks/useStartGame";
import { rememberActiveGame } from "@/store/autosave";
import { Icon } from "../icons/Icon";

const NICK_KEY = "deduzzle:nickname";

/**
 * 같은 문제 시작하기 (오늘의 퍼즐 · 친구 도전 공용).
 * 계정 이름이 있으면 그 이름으로, 게스트는 닉네임을 적고 시작한다.
 * 이미 푼 문제면 그 기록으로, 풀던 판이 있으면 이어서 풀기로 보낸다.
 */
export function SameProblemStart({ source, label }: { source: { daily: true } | { challengeOf: string } | { customId: string }; label: string }) {
  const router = useRouter();
  const user = useAuthUser();
  const { me } = useAccount(user);
  const { pending, start } = useStartGame();
  const [nick, setNick] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    try {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setNick(localStorage.getItem(NICK_KEY) ?? "");
    } catch {}
  }, []);

  const username = me?.username ?? null;
  const needsName = user !== undefined && !username;

  const go = async () => {
    const name = username ?? nick.trim();
    if (!name) return setError("닉네임을 적어 주세요.");
    setError(null);
    try {
      if (!username) localStorage.setItem(NICK_KEY, name);
    } catch {}
    try {
      // 자릿수·힌트 양은 문제에 따라 서버가 정한다
      if (await start({ digitCount: 4, hintAmount: "normal", nickname: name, source })) router.push("/play");
    } catch (e) {
      if (e instanceof ApiError && e.status === 409 && typeof e.body?.existingGameId === "string") {
        const id = e.body.existingGameId;
        if (e.body.existingStatus === "won") return router.push(`/g/${id}`);
        rememberActiveGame(id);
        return router.push("/play");
      }
      setError(e instanceof Error ? e.message : "시작하지 못했어요.");
    }
  };

  return (
    <div className="flex flex-col gap-2">
      {needsName && (
        <input
          value={nick}
          onChange={(e) => setNick(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && go()}
          maxLength={20}
          placeholder="닉네임 (순위에 보여요)"
          aria-label="닉네임"
          className="h-12 rounded-2xl border-2 border-ink-200 bg-paper px-4 text-[15px] focus:border-sage-500 focus:outline-none dark:border-ink-700 dark:bg-ink-950"
        />
      )}
      <button
        type="button"
        onClick={go}
        disabled={pending || user === undefined}
        className="inline-flex h-14 items-center justify-center gap-2 rounded-2xl bg-sage-600 text-base font-bold text-white shadow-sm transition hover:-translate-y-0.5 hover:bg-sage-500 active:translate-y-0 active:scale-[0.99] disabled:opacity-60"
      >
        {pending ? "문제 불러오는 중..." : label}
        {!pending && <Icon name="arrowRight" className="h-5 w-5" />}
      </button>
      {error && <p className="text-sm text-clay-600">{error}</p>}
    </div>
  );
}
