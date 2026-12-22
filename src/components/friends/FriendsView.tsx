"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { addFriend, answerFriend, fetchFriends, removeFriend, type FriendsResponse } from "@/lib/api";
import { fmtScore } from "@/lib/puzzle/score";
import { useSubmitLock } from "@/lib/hooks/useSubmitLock";
import { FRIENDS_EVENT } from "@/lib/useFriendRequests";
import { MEDAL } from "../LeaderboardView";
import { Icon } from "../icons/Icon";
import { Skeleton } from "../feedback/Skeleton";
import { ErrorPanel } from "../feedback/ErrorPanel";

const card = "rounded-3xl border border-ink-200 bg-paper p-5 shadow-sm sm:p-6 dark:border-ink-800 dark:bg-ink-900";
const small = "rounded-full px-3 py-1.5 text-xs font-semibold transition disabled:opacity-50";

/** 친구: 이름으로 추가 · 받은 요청 · 친구 순위(총점, 오늘의 퍼즐) · 친구가 올린 문제 · 보낸 요청 */
export function FriendsView() {
  const [data, setData] = useState<FriendsResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [tick, setTick] = useState(0);
  const [name, setName] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [copied, setCopied] = useState(false);
  const { pending, run } = useSubmitLock();

  useEffect(() => {
    let alive = true;
    fetchFriends()
      .then((r) => alive && setData(r))
      .catch((e) => alive && setError(e instanceof Error ? e.message : "불러오지 못했어요."));
    return () => {
      alive = false;
    };
  }, [tick]);

  const refresh = () => {
    setTick((t) => t + 1);
    window.dispatchEvent(new Event(FRIENDS_EVENT));
  };
  const act = (fn: () => Promise<unknown>, ok?: string) =>
    run(async () => {
      setMsg(null);
      try {
        await fn();
        if (ok) setMsg({ ok: true, text: ok });
        refresh();
      } catch (e) {
        setMsg({ ok: false, text: e instanceof Error ? e.message : "처리하지 못했어요." });
      }
    });

  if (error) return <div className={card}><ErrorPanel message={error} onRetry={() => { setError(null); setTick((t) => t + 1); }} /></div>;
  if (!data)
    return (
      <div className="flex flex-col gap-4" role="status" aria-busy="true">
        <Skeleton className="h-28 rounded-3xl" />
        <Skeleton className="h-60 rounded-3xl" />
      </div>
    );
  if (data.needsAccount)
    return (
      <div className={`${card} flex flex-col items-center gap-3 py-10 text-center`}>
        <Icon name="users" className="h-9 w-9 text-sage-600" />
        <p className="font-bold text-ink-800 dark:text-ink-100">친구는 계정이 있어야 쓸 수 있어요</p>
        <p className="text-sm text-ink-500">Google로 로그인하고 계정 이름을 만들면, 이름으로 친구를 추가하고 점수를 겨룰 수 있어요.</p>
        <Link href="/me" className="mt-1 rounded-full bg-sage-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-sage-500">
          계정 만들기
        </Link>
      </div>
    );

  const friends = data.ranking.filter((r) => !r.isMe);
  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/u/${encodeURIComponent(data.me)}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {}
  };

  return (
    <div className="flex flex-col gap-5">
      <section className={`${card} flex flex-col gap-3`}>
        <h2 className="text-base font-bold text-ink-800 dark:text-ink-100">친구 추가</h2>
        <form
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            if (!name.trim()) return setMsg({ ok: false, text: "친구의 계정 이름을 적어 주세요." });
            void act(async () => {
              const r = await addFriend(name.trim());
              setName("");
              setMsg({ ok: true, text: r.status === "friends" ? `${r.username}님과 친구가 됐어요!` : `${r.username}님에게 친구 요청을 보냈어요.` });
            });
          }}
          className="flex gap-2"
        >
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={12}
            placeholder="친구의 계정 이름"
            aria-label="친구의 계정 이름"
            className="h-12 min-w-0 flex-1 rounded-2xl border-2 border-ink-200 bg-paper px-4 text-[15px] focus:border-sage-500 focus:outline-none dark:border-ink-700 dark:bg-ink-950"
          />
          <button type="submit" disabled={pending} className="h-12 shrink-0 rounded-2xl bg-sage-600 px-5 font-bold text-white hover:bg-sage-500 disabled:opacity-60">
            요청
          </button>
        </form>
        {msg && <p role="status" className={`text-sm ${msg.ok ? "text-sage-700 dark:text-sage-300" : "text-clay-600"}`}>{msg.text}</p>}
        <button type="button" onClick={copyLink} className="inline-flex items-center gap-1.5 self-start text-sm font-semibold text-ink-500 hover:text-ink-800 dark:hover:text-ink-200">
          <Icon name={copied ? "check" : "external"} className="h-4 w-4" />
          {copied ? "복사했어요" : `내 프로필 링크 복사 (${data.me})`}
        </button>
        <p className="-mt-2 text-xs text-ink-400">링크를 받은 친구가 내 프로필에서 바로 친구 추가를 누를 수 있어요.</p>
      </section>

      {data.incoming.length > 0 && (
        <section className={`${card} flex flex-col gap-2 ring-2 ring-mustard-300 dark:ring-mustard-700`}>
          <h2 className="flex items-center gap-2 text-base font-bold text-ink-800 dark:text-ink-100">
            <Icon name="bell" className="h-4 w-4 text-mustard-600" />
            받은 친구 요청 {data.incoming.length}
          </h2>
          <ul className="flex flex-col">
            {data.incoming.map((r) => (
              <li key={r.username} className="flex items-center gap-2 border-t border-ink-100 py-2.5 first:border-t-0 dark:border-ink-800">
                <Link href={`/u/${encodeURIComponent(r.username)}`} className="min-w-0 flex-1 truncate font-semibold text-ink-800 hover:underline dark:text-ink-100">
                  {r.username}
                </Link>
                <button type="button" disabled={pending} onClick={() => act(() => answerFriend(r.username, true), `${r.username}님과 친구가 됐어요!`)} className={`${small} bg-sage-600 text-white hover:bg-sage-500`}>
                  수락
                </button>
                <button type="button" disabled={pending} onClick={() => act(() => answerFriend(r.username, false))} className={`${small} text-ink-500 ring-1 ring-ink-200 hover:bg-ink-50 dark:ring-ink-700 dark:hover:bg-ink-800`}>
                  거절
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className={card}>
        <h2 className="text-base font-bold text-ink-800 dark:text-ink-100">친구 순위</h2>
        <p className="mb-3 text-xs text-ink-400">나와 친구들의 총점 순 · 오늘 칸은 오늘의 퍼즐 점수</p>
        {friends.length === 0 ? (
          <p className="py-6 text-center text-sm text-ink-400">아직 친구가 없어요. 이름으로 추가하거나 프로필 링크를 보내 보세요.</p>
        ) : (
          <ol className="flex flex-col">
            {data.ranking.map((r) => (
              <li key={r.username} className={`flex items-center gap-3 border-t border-ink-100 py-2.5 first:border-t-0 dark:border-ink-800 ${r.isMe ? "-mx-3 rounded-xl bg-mustard-50/80 px-3 dark:bg-mustard-950/30" : ""}`}>
                <span className={`w-6 text-center font-bold ${r.rank <= 3 ? MEDAL[r.rank - 1] : "text-ink-400"}`}>{r.rank}</span>
                <Link href={`/u/${encodeURIComponent(r.username)}`} className="min-w-0 flex-1 truncate font-semibold text-ink-800 hover:underline dark:text-ink-100">
                  {r.username}
                  {r.isMe && <span className="ml-1.5 rounded-md bg-mustard-200 px-1.5 py-0.5 text-[11px] font-bold text-mustard-800">나</span>}
                </Link>
                <span className="hidden text-xs tabular-nums text-ink-400 sm:inline">{r.solved}판 풂 · 최고 {fmtScore(r.best)}</span>
                <span className={`w-16 text-right text-xs tabular-nums ${r.today === null ? "text-ink-300 dark:text-ink-600" : "font-semibold text-clay-600 dark:text-clay-300"}`}>
                  오늘 {r.today === null ? "—" : fmtScore(r.today)}
                </span>
                <span className="w-20 text-right font-bold tabular-nums text-sage-700 dark:text-sage-300">{fmtScore(r.total)}</span>
              </li>
            ))}
          </ol>
        )}
        {friends.length > 0 && (
          <Link href="/daily" className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-sage-700 hover:underline dark:text-sage-300">
            오늘의 퍼즐로 겨루기 <Icon name="arrowRight" className="h-3.5 w-3.5" />
          </Link>
        )}
      </section>

      {data.puzzles.length > 0 && (
        <section className={card}>
          <h2 className="mb-2 text-base font-bold text-ink-800 dark:text-ink-100">친구가 낸 문제</h2>
          <ul className="flex flex-col">
            {data.puzzles.map((p) => (
              <li key={p.id} className="border-t border-ink-100 first:border-t-0 dark:border-ink-800">
                <Link href={`/p/${p.id}`} className="flex items-center gap-3 py-2.5 hover:opacity-80">
                  <Icon name="puzzle" className="h-4 w-4 shrink-0 text-sage-600" />
                  <span className="min-w-0 flex-1 truncate font-semibold text-ink-800 dark:text-ink-100">{p.title}</span>
                  <span className="shrink-0 text-xs text-ink-400">
                    {p.creatorName} · {p.digitCount}자리
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {data.outgoing.length > 0 && (
        <section className={card}>
          <h2 className="mb-2 text-base font-bold text-ink-800 dark:text-ink-100">보낸 요청</h2>
          <ul className="flex flex-col">
            {data.outgoing.map((r) => (
              <li key={r.username} className="flex items-center gap-2 border-t border-ink-100 py-2.5 first:border-t-0 dark:border-ink-800">
                <span className="min-w-0 flex-1 truncate text-ink-700 dark:text-ink-200">{r.username}</span>
                <span className="text-xs text-ink-400">수락 기다리는 중</span>
                <button type="button" disabled={pending} onClick={() => act(() => removeFriend(r.username))} className={`${small} text-ink-500 ring-1 ring-ink-200 hover:bg-ink-50 dark:ring-ink-700 dark:hover:bg-ink-800`}>
                  취소
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {friends.length > 0 && (
        <p className="text-center text-xs text-ink-400">친구를 끊으려면 친구 프로필에서 친구 버튼을 누르세요.</p>
      )}
    </div>
  );
}
