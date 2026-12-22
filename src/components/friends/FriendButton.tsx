"use client";

import { useState } from "react";
import { addFriend, answerFriend, removeFriend, type FriendRelation } from "@/lib/api";
import { useSubmitLock } from "@/lib/hooks/useSubmitLock";
import { FRIENDS_EVENT } from "@/lib/useFriendRequests";
import { Icon } from "../icons/Icon";

const btn = "rounded-full px-4 py-2 text-sm font-semibold transition disabled:opacity-50";

/** 프로필의 친구 버튼: 친구 추가 → 요청 보냄(취소) / 받은 요청 수락·거절 / 친구(끊기) */
export function FriendButton({ username, initial }: { username: string; initial: FriendRelation }) {
  const [rel, setRel] = useState<FriendRelation>(initial);
  const [confirmUnfriend, setConfirmUnfriend] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { pending, run } = useSubmitLock();

  const act = (fn: () => Promise<{ status: FriendRelation }>) =>
    run(async () => {
      setError(null);
      try {
        const r = await fn();
        setRel(r.status);
        setConfirmUnfriend(false);
        window.dispatchEvent(new Event(FRIENDS_EVENT));
      } catch (e) {
        setError(e instanceof Error ? e.message : "처리하지 못했어요.");
      }
    });

  return (
    <div className="flex flex-col items-end gap-1">
      <div className="flex gap-1.5">
        {rel === "none" && (
          <button type="button" disabled={pending} onClick={() => act(() => addFriend(username))} className={`${btn} bg-sage-600 text-white hover:bg-sage-500`}>
            친구 추가
          </button>
        )}
        {rel === "outgoing" && (
          <button type="button" disabled={pending} onClick={() => act(() => removeFriend(username))} className={`${btn} text-ink-500 ring-1 ring-ink-200 hover:bg-ink-50 dark:ring-ink-700 dark:hover:bg-ink-800`}>
            요청 보냄 · 취소
          </button>
        )}
        {rel === "incoming" && (
          <>
            <button type="button" disabled={pending} onClick={() => act(() => answerFriend(username, true))} className={`${btn} bg-sage-600 text-white hover:bg-sage-500`}>
              친구 수락
            </button>
            <button type="button" disabled={pending} onClick={() => act(() => answerFriend(username, false))} className={`${btn} text-ink-500 ring-1 ring-ink-200 hover:bg-ink-50 dark:ring-ink-700 dark:hover:bg-ink-800`}>
              거절
            </button>
          </>
        )}
        {rel === "friends" &&
          (confirmUnfriend ? (
            <>
              <button type="button" disabled={pending} onClick={() => act(() => removeFriend(username))} className={`${btn} bg-clay-600 text-white hover:bg-clay-500`}>
                친구 끊기
              </button>
              <button type="button" onClick={() => setConfirmUnfriend(false)} className={`${btn} text-ink-500`}>
                취소
              </button>
            </>
          ) : (
            <button type="button" onClick={() => setConfirmUnfriend(true)} className={`${btn} inline-flex items-center gap-1 bg-sage-50 text-sage-800 ring-1 ring-sage-200 dark:bg-sage-950 dark:text-sage-200 dark:ring-sage-800`}>
              <Icon name="check" className="h-4 w-4" strokeWidth={2.5} />
              친구
            </button>
          ))}
      </div>
      {error && <p className="text-xs text-clay-600">{error}</p>}
    </div>
  );
}
