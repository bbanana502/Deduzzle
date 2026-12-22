"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { cleanupGuests, deleteAccount, fetchAdminAccounts, type AdminAccount } from "@/lib/api";
import { fmtScore } from "@/lib/puzzle/score";
import { useSubmitLock } from "@/lib/hooks/useSubmitLock";
import { Icon } from "../icons/Icon";
import { Skeleton } from "../feedback/Skeleton";
import { ErrorPanel } from "../feedback/ErrorPanel";
import { ConfirmDialog } from "./ConfirmDialog";

type Kind = "all" | "google" | "guest";
const card = "rounded-3xl border border-ink-200 bg-paper shadow-sm dark:border-ink-800 dark:bg-ink-900";

function ago(iso: string | null) {
  if (!iso) return "—";
  const m = Math.floor((Date.now() - Date.parse(iso)) / 60_000);
  if (m < 60) return `${Math.max(1, m)}분 전`;
  if (m < 60 * 24) return `${Math.floor(m / 60)}시간 전`;
  if (m < 60 * 24 * 30) return `${Math.floor(m / 1440)}일 전`;
  return new Date(iso).toLocaleDateString("ko-KR");
}

/**
 * 계정 관리: Google 계정과 게스트를 나눠서 보고, 계정을 지우거나 기록 없는 오래된 게스트를 한 번에 정리한다.
 * 게스트는 처음 접속하면 자동으로 생기는 익명 계정이라 많아지기 쉽다.
 */
export function AccountManager() {
  const [kind, setKind] = useState<Kind>("google");
  const [q, setQ] = useState("");
  const [query, setQuery] = useState("");
  const [data, setData] = useState<Awaited<ReturnType<typeof fetchAdminAccounts>> | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [tick, setTick] = useState(0);
  const [toDelete, setToDelete] = useState<AdminAccount | null>(null);
  const [cleanup, setCleanup] = useState(false);
  const del = useSubmitLock();

  useEffect(() => {
    const id = setTimeout(() => setQuery(q.trim()), 300);
    return () => clearTimeout(id);
  }, [q]);

  useEffect(() => {
    let alive = true;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setError(null);
    fetchAdminAccounts({ kind, q: query || undefined })
      .then((r) => alive && setData(r))
      .catch((e) => alive && setError(e instanceof Error ? e.message : "불러오지 못했어요."));
    return () => {
      alive = false;
    };
  }, [kind, query, tick]);

  const confirmDelete = () =>
    del.run(async () => {
      if (!toDelete) return;
      try {
        await deleteAccount(toDelete.id);
        setNotice(`${toDelete.username ?? toDelete.nickname ?? "게스트"} 계정과 기록을 지웠어요.`);
        setTick((t) => t + 1);
      } catch (e) {
        setNotice(e instanceof Error ? e.message : "지우지 못했어요.");
      }
      setToDelete(null);
    });

  const confirmCleanup = () =>
    del.run(async () => {
      try {
        const r = await cleanupGuests();
        setNotice(`기록 없는 게스트 ${r.removed}명을 정리했어요.`);
        setTick((t) => t + 1);
      } catch (e) {
        setNotice(e instanceof Error ? e.message : "정리하지 못했어요.");
      }
      setCleanup(false);
    });

  const c = data?.counts;
  const TABS: { value: Kind; label: string; count?: number }[] = [
    { value: "google", label: "Google 계정", count: c?.google },
    { value: "guest", label: "게스트", count: c?.guest },
    { value: "all", label: "전체", count: c?.all },
  ];

  return (
    <div className="flex flex-col gap-4">
      <header>
        <h1 className="text-2xl font-bold text-ink-900 dark:text-ink-50">계정 관리</h1>
        <p className="mt-1 text-sm text-ink-500">
          <b className="text-ink-700 dark:text-ink-200">Google 계정</b>은 로그인한 사람, <b className="text-ink-700 dark:text-ink-200">게스트</b>는 로그인 없이 처음 접속할 때 자동으로 생기는 임시 계정이에요. 그래서 게스트가 많아지기 쉬워요.
        </p>
      </header>

      {data?.admin && (
        <div className="flex items-center gap-3 rounded-2xl border border-clay-200 bg-clay-50 px-4 py-3 dark:border-clay-800 dark:bg-clay-950/40">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-clay-500 text-white">
            <Icon name="lock" className="h-4 w-4" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-bold text-ink-800 dark:text-ink-100">관리자 계정 (고정)</span>
            <span className="block truncate text-xs text-ink-500">{data.admin.email} · 마지막 로그인 {ago(data.admin.lastSignInAt)}</span>
          </span>
          <span className="shrink-0 text-xs text-ink-400">목록·개수에서 빠지고 지울 수 없어요</span>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {TABS.map((t) => (
            <button
              key={t.value}
              type="button"
              onClick={() => setKind(t.value)}
              aria-pressed={kind === t.value}
              className={`inline-flex h-10 items-center gap-1.5 rounded-full px-4 text-sm font-semibold transition ${
                kind === t.value ? "bg-sage-600 text-white shadow-sm" : "bg-ink-100 text-ink-600 hover:bg-ink-200 dark:bg-ink-800 dark:text-ink-300"
              }`}
            >
              {t.label}
              {t.count !== undefined && <span className={`rounded-full px-1.5 text-xs tabular-nums ${kind === t.value ? "bg-white/25" : "bg-ink-200 dark:bg-ink-700"}`}>{t.count}</span>}
            </button>
          ))}
        </div>
        {!!c?.emptyGuests && (
          <button
            type="button"
            onClick={() => setCleanup(true)}
            className="inline-flex h-10 items-center gap-1.5 rounded-full px-4 text-sm font-semibold text-clay-600 ring-1 ring-clay-200 hover:bg-clay-50 dark:text-clay-300 dark:ring-clay-800 dark:hover:bg-clay-950"
          >
            기록 없는 게스트 {c.emptyGuests}명 정리
          </button>
        )}
      </div>

      <input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="계정 이름 · 닉네임 · 이메일 검색"
        maxLength={60}
        className="h-11 rounded-2xl border border-ink-200 bg-paper px-4 text-sm focus:border-sage-500 focus:outline-none dark:border-ink-700 dark:bg-ink-950"
      />

      {notice && (
        <div role="status" className="flex items-center justify-between gap-3 rounded-2xl bg-sage-50 px-4 py-3 text-sm text-sage-800 dark:bg-sage-950/50 dark:text-sage-200">
          {notice}
          <button type="button" onClick={() => setNotice(null)} aria-label="닫기" className="text-sage-600">
            <Icon name="close" className="h-4 w-4" />
          </button>
        </div>
      )}

      <div className={`${card} overflow-hidden`}>
        {error ? (
          <ErrorPanel message={error} onRetry={() => setTick((t) => t + 1)} />
        ) : !data ? (
          <div className="flex flex-col gap-3 p-5" role="status" aria-busy="true">
            {Array.from({ length: 5 }, (_, i) => (
              <Skeleton key={i} className="h-12 rounded-2xl" />
            ))}
          </div>
        ) : data.accounts.length === 0 ? (
          <p className="p-8 text-center text-sm text-ink-400">조건에 맞는 계정이 없어요.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="text-xs font-semibold text-ink-500 dark:text-ink-400">
                <tr>
                  <th className="px-5 py-2.5">계정</th>
                  <th className="px-2 py-2.5 text-right">시작한 판</th>
                  <th className="px-2 py-2.5 text-right">푼 판</th>
                  <th className="px-2 py-2.5 text-right">최고 점수</th>
                  <th className="px-2 py-2.5">마지막 플레이</th>
                  <th className="px-2 py-2.5">만든 날</th>
                  <th className="px-5 py-2.5" />
                </tr>
              </thead>
              <tbody>
                {data.accounts.map((a) => (
                  <tr key={a.id} className="border-t border-ink-100 dark:border-ink-800">
                    <td className="max-w-64 px-5 py-3">
                      <div className="flex items-center gap-2.5">
                        <span
                          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-xs font-bold ${
                            a.kind === "google" ? "bg-sage-600 text-white" : "bg-ink-100 text-ink-400 dark:bg-ink-800"
                          }`}
                        >
                          {a.kind === "google" ? (a.username ?? a.email ?? "?").slice(0, 1).toUpperCase() : <Icon name="users" className="h-4 w-4" />}
                        </span>
                        <span className="min-w-0">
                          <span className="flex items-center gap-1.5 truncate font-semibold text-ink-800 dark:text-ink-100">
                            {a.username ? (
                              <Link href={`/u/${encodeURIComponent(a.username)}`} target="_blank" className="hover:underline">
                                {a.username}
                              </Link>
                            ) : (
                              a.nickname ?? (a.kind === "guest" ? "게스트" : "이름 없음")
                            )}
                            {a.isMe && <span className="rounded bg-clay-100 px-1.5 text-[10px] font-bold text-clay-700">지금 관리자 로그인</span>}
                          </span>
                          <span className="block truncate text-xs text-ink-400">{a.email ?? (a.kind === "guest" ? "로그인 안 한 임시 계정" : "")}</span>
                        </span>
                      </div>
                    </td>
                    <td className="px-2 py-3 text-right tabular-nums">{a.played}</td>
                    <td className="px-2 py-3 text-right tabular-nums">{a.won}</td>
                    <td className="px-2 py-3 text-right tabular-nums">{a.best !== null ? fmtScore(a.best) : "—"}</td>
                    <td className="px-2 py-3 text-xs text-ink-500">{ago(a.lastPlayed)}</td>
                    <td className="px-2 py-3 text-xs text-ink-500">{new Date(a.createdAt).toLocaleDateString("ko-KR")}</td>
                    <td className="px-5 py-3 text-right">
                      {!a.isMe && (
                        <button
                          type="button"
                          onClick={() => setToDelete(a)}
                          className="rounded-full px-3 py-1.5 text-xs font-semibold text-clay-500 hover:bg-clay-50 dark:hover:bg-clay-950"
                        >
                          삭제
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <ConfirmDialog
        open={!!toDelete}
        title="계정을 삭제할까요?"
        body={
          toDelete && (
            <>
              <b>{toDelete.username ?? toDelete.nickname ?? "게스트"}</b> 계정과 게임 기록 {toDelete.played}판, 문의·첨부 사진이 모두 지워져요. 되돌릴 수 없어요.
            </>
          )
        }
        confirmLabel="삭제"
        busy={del.pending}
        onConfirm={confirmDelete}
        onCancel={() => !del.pending && setToDelete(null)}
      />
      <ConfirmDialog
        open={cleanup}
        title="기록 없는 게스트를 정리할까요?"
        body={
          <>
            게임을 한 판도 하지 않았고 만든 지 {data?.guestCleanupDays ?? 7}일이 지난 게스트 {c?.emptyGuests ?? 0}명을 지워요. 기록이 있는 게스트와 Google 계정은 그대로예요.
          </>
        }
        confirmLabel="정리"
        busy={del.pending}
        onConfirm={confirmCleanup}
        onCancel={() => !del.pending && setCleanup(false)}
      />
    </div>
  );
}
