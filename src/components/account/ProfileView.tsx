"use client";

import { fmtScore } from "@/lib/puzzle/score";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { fetchProfile, type ProfileResponse } from "@/lib/api";
import { fmtDuration, type GameRecord } from "@/lib/account";
import { UsernameForm } from "./UsernameForm";
import { HINT_LEVEL_LABEL } from "@/lib/entry";
import { ProfileSkeleton } from "../feedback/skeletons";
import { ErrorPanel } from "../feedback/ErrorPanel";
import { ApiError } from "@/lib/api";
import { useSubmitLock } from "@/lib/hooks/useSubmitLock";

const card = "rounded-3xl border border-ink-200 bg-paper shadow-sm dark:border-ink-800 dark:bg-ink-900";

function Stat({ label, value, accent, className = "" }: { label: string; value: string; accent?: boolean; className?: string }) {
  return (
    <div className={`flex flex-col gap-1 rounded-2xl bg-ink-50 px-4 py-3 dark:bg-ink-800/60 ${className}`}>
      <span className="text-xs font-semibold text-ink-500 dark:text-ink-400">{label}</span>
      <span className={`text-xl font-bold tabular-nums ${accent ? "text-sage-700 dark:text-sage-300" : "text-ink-800 dark:text-ink-100"}`}>{value}</span>
    </div>
  );
}

function GameRow({ g }: { g: GameRecord }) {
  const date = new Date(g.created_at);
  const won = g.status === "won";
  return (
    <li className="border-t border-ink-100 first:border-t-0 dark:border-ink-800">
      <Link href={`/g/${g.id}`} className="grid grid-cols-[auto_1fr_auto] items-center gap-3 px-4 py-3 transition hover:bg-ink-50 sm:px-5 dark:hover:bg-ink-800/60">
      <span
        className={`flex h-11 w-11 flex-col items-center justify-center rounded-xl text-xs font-bold leading-tight ${
          won ? "bg-sage-600 text-white" : "bg-ink-100 text-ink-400 dark:bg-ink-800"
        }`}
      >
        <span className="text-base">{g.digit_count}</span>자리
      </span>
      <div className="min-w-0">
        <p className="text-sm font-semibold text-ink-800 dark:text-ink-100">
          {HINT_LEVEL_LABEL[g.hint_level]}
          {!won && <span className="ml-2 rounded-md bg-ink-100 px-1.5 py-0.5 text-[11px] font-bold text-ink-500 dark:bg-ink-800">미완료</span>}
        </p>
        <p className="truncate text-xs text-ink-500 dark:text-ink-400">
          {date.toLocaleDateString("ko-KR", { month: "short", day: "numeric" })}{" "}
          {date.toLocaleTimeString("ko-KR", { hour: "2-digit", minute: "2-digit" })}
          {won && ` · 시도 ${g.attempts}회 · 추가 힌트 ${g.extra_hints}개 · ${fmtDuration(g.time_ms ?? 0)}`}
        </p>
      </div>
      <span className={`text-right text-lg font-bold tabular-nums ${won ? "text-sage-700 dark:text-sage-300" : "text-ink-300 dark:text-ink-600"}`}>
        {won ? `${fmtScore(g.score)}점` : "—"}
      </span>
      </Link>
    </li>
  );
}

/** 프로필: 계정 이름 · 가입일 · 통계 · 자릿수별 최고 기록 · 게임 기록 */
export function ProfileView({ username }: { username: string }) {
  const router = useRouter();
  const [data, setData] = useState<ProfileResponse | null>(null);
  const [games, setGames] = useState<GameRecord[]>([]);
  const [next, setNext] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const { pending: loadingMore, run: runMore } = useSubmitLock();
  const [moreError, setMoreError] = useState(false);
  const [retryTick, setRetryTick] = useState(0);
  const [notFound, setNotFound] = useState(false);
  const [renaming, setRenaming] = useState(false);

  useEffect(() => {
    let alive = true;
    fetchProfile(username)
      .then((r) => {
        if (!alive) return;
        setData(r);
        setGames(r.games);
        setNext(r.nextBefore);
      })
      .catch((e) => {
        if (!alive) return;
        setNotFound(e instanceof ApiError && e.status === 404);
        setError(e instanceof Error ? e.message : "프로필을 불러오지 못했어요.");
      });
    return () => {
      alive = false;
    };
  }, [username, retryTick]);

  async function loadMore() {
    if (!next) return;
    await runMore(async () => {
      setMoreError(false);
      try {
        const r = await fetchProfile(username, next);
        setGames((g) => [...g, ...r.games]);
        setNext(r.nextBefore);
      } catch {
        setMoreError(true);
      }
    });
  }

  if (error) {
    return (
      <div className={card}>
        {/* 없는 계정이면 다시 시도해도 같으므로 버튼 없이 */}
        <ErrorPanel
          message={error}
          onRetry={
            notFound
              ? undefined
              : () => {
                  setError(null);
                  setRetryTick((t) => t + 1);
                }
          }
        />
      </div>
    );
  }
  if (!data) return <ProfileSkeleton />;

  const s = data.stats;
  const joined = new Date(data.joinedAt).toLocaleDateString("ko-KR", { year: "numeric", month: "long", day: "numeric" });

  return (
    <div className="flex flex-col gap-5">
      <section className={`${card} rise flex flex-col gap-5 p-5 sm:p-7`}>
        <div className="flex items-center gap-4">
          <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-sage-400 to-sage-700 text-3xl font-bold text-white shadow-sm">
            {data.username.slice(0, 1).toUpperCase()}
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="truncate text-2xl font-bold text-ink-900 sm:text-3xl dark:text-ink-50">{data.username}</h1>
              {data.isMe && <span className="rounded-full bg-sage-100 px-2.5 py-0.5 text-xs font-bold text-sage-700 dark:bg-sage-900 dark:text-sage-200">내 계정</span>}
            </div>
            <p className="mt-0.5 text-sm text-ink-500 dark:text-ink-400">{joined} 가입</p>
          </div>
          {data.isMe && !renaming && (
            <button
              type="button"
              onClick={() => setRenaming(true)}
              className="shrink-0 rounded-full px-4 py-2 text-sm font-semibold text-ink-600 ring-1 ring-ink-200 hover:bg-ink-50 dark:text-ink-300 dark:ring-ink-700 dark:hover:bg-ink-800"
            >
              이름 바꾸기
            </button>
          )}
        </div>

        {renaming && (
          <UsernameForm
            initial={data.username}
            submitLabel="이름 저장"
            onCancel={() => setRenaming(false)}
            onSaved={(name) => {
              setRenaming(false);
              router.replace(`/u/${encodeURIComponent(name)}`);
            }}
          />
        )}

        {s && (
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
            {/* 총 점수는 한 줄 전체로: 2열·3열 어느 쪽에서도 나머지 6칸이 고르게 맞는다 */}
            <Stat label="총 점수" value={`${(s.totalScore ?? 0).toLocaleString("ko-KR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}점`} accent className="col-span-full" />
            <Stat label="푼 퍼즐" value={`${s.solved}개`} accent />
            <Stat label="최고 점수" value={s.best !== null ? `${fmtScore(s.best)}점` : "—"} accent />
            <Stat label="평균 점수" value={s.average !== null ? `${fmtScore(s.average)}점` : "—"} />
            <Stat label="최단 시간" value={s.fastestMs !== null ? fmtDuration(s.fastestMs) : "—"} />
            <Stat label="총 플레이 시간" value={fmtDuration(s.totalMs)} />
            <Stat label="시작한 게임" value={`${s.played}판`} />
          </div>
        )}
      </section>

      {s && s.byDigits.length > 0 && (
        <section className={`${card} p-5 sm:p-6`}>
          <h2 className="mb-3 text-base font-bold text-ink-800 dark:text-ink-100">자릿수별 최고 기록</h2>
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
            {s.byDigits.map((d) => (
              <div key={d.digits} className="flex items-center gap-3 rounded-2xl ring-1 ring-ink-200 px-3 py-2.5 dark:ring-ink-700">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-sage-600 font-mono text-lg font-bold text-white">{d.digits}</span>
                <div className="min-w-0">
                  <p className="font-bold tabular-nums text-ink-800 dark:text-ink-100">{fmtScore(d.best)}점</p>
                  <p className="truncate text-xs text-ink-500">
                    {fmtDuration(d.fastestMs)} · {d.solved}번 풂
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      <section className={`${card} overflow-hidden`}>
        <h2 className="px-5 pb-2 pt-5 text-base font-bold text-ink-800 sm:px-6 dark:text-ink-100">
          게임 기록 {data.isMe && <span className="text-xs font-medium text-ink-400">미완료 게임은 나에게만 보여요</span>}
        </h2>
        {games.length === 0 ? (
          <p className="px-5 pb-6 text-sm text-ink-400">아직 게임 기록이 없어요.</p>
        ) : (
          <ul>
            {games.map((g) => (
              <GameRow key={g.id} g={g} />
            ))}
          </ul>
        )}
        {next && (
          <div className="border-t border-ink-100 p-3 dark:border-ink-800">
            <button
              type="button"
              onClick={loadMore}
              disabled={loadingMore}
              className="h-11 w-full rounded-2xl text-sm font-semibold text-sage-700 hover:bg-sage-50 disabled:opacity-60 dark:text-sage-300 dark:hover:bg-ink-800"
            >
              {loadingMore ? "불러오는 중..." : moreError ? "못 불러왔어요 · 다시 시도" : "더 보기"}
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
