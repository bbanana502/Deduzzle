"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { deletePuzzle, fetchAdminPuzzles, setPuzzleHidden, type AdminPuzzle } from "@/lib/api";
import { useSubmitLock } from "@/lib/hooks/useSubmitLock";
import { Icon } from "../icons/Icon";
import { Skeleton } from "../feedback/Skeleton";
import { ErrorPanel } from "../feedback/ErrorPanel";
import { ConfirmDialog } from "./ConfirmDialog";

type Filter = "reported" | "public" | "hidden" | "all";
const FILTERS: { key: Filter; label: string }[] = [
  { key: "reported", label: "신고됨" },
  { key: "public", label: "게시판 공개" },
  { key: "hidden", label: "숨김" },
  { key: "all", label: "전체" },
];
const card = "rounded-3xl border border-ink-200 bg-paper shadow-sm dark:border-ink-800 dark:bg-ink-900";

/**
 * 문제 관리: 사용자가 만든 문제의 제목·한마디를 보고 숨기거나 지운다.
 * 3명이 신고하면 자동으로 숨겨지며, 여기서 확인해 되돌리면(숨김 해제) 신고 기록도 비워진다.
 */
export function PuzzleManager() {
  const [items, setItems] = useState<AdminPuzzle[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<Filter>("reported");
  const [tick, setTick] = useState(0);
  const [toDelete, setToDelete] = useState<AdminPuzzle | null>(null);
  const lock = useSubmitLock();

  useEffect(() => {
    let alive = true;
    fetchAdminPuzzles()
      .then((r) => alive && setItems(r))
      .catch((e) => alive && setError(e instanceof Error ? e.message : "불러오지 못했어요."));
    return () => {
      alive = false;
    };
  }, [tick]);

  const count = (f: Filter) =>
    (items ?? []).filter((p) => (f === "reported" ? p.reports > 0 : f === "public" ? p.is_public && !p.hidden : f === "hidden" ? p.hidden : true)).length;
  const shown = (items ?? []).filter((p) => (filter === "reported" ? p.reports > 0 : filter === "public" ? p.is_public && !p.hidden : filter === "hidden" ? p.hidden : true));

  const toggle = (p: AdminPuzzle) =>
    lock.run(async () => {
      await setPuzzleHidden(p.id, !p.hidden);
      setItems((list) => list?.map((x) => (x.id === p.id ? { ...x, hidden: !p.hidden, reports: p.hidden ? 0 : x.reports, reasons: p.hidden ? [] : x.reasons } : x)) ?? null);
    });

  if (error) return <div className={`${card} p-6`}><ErrorPanel message={error} onRetry={() => { setError(null); setTick((t) => t + 1); }} /></div>;

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-ink-500">사용자가 만든 문제예요. 신고가 3번 쌓이면 자동으로 숨겨져요. 숨김을 풀면 신고 기록도 비워져요.</p>
      <div className="flex gap-1.5 overflow-x-auto">
        {FILTERS.map((f) => (
          <button
            key={f.key}
            type="button"
            aria-pressed={filter === f.key}
            onClick={() => setFilter(f.key)}
            className={`shrink-0 rounded-full px-4 py-2 text-sm font-semibold transition ${filter === f.key ? "bg-ink-900 text-white dark:bg-ink-50 dark:text-ink-900" : "text-ink-500 ring-1 ring-ink-200 hover:bg-ink-50 dark:ring-ink-700 dark:hover:bg-ink-800"}`}
          >
            {f.label} <span className="tabular-nums opacity-70">{items ? count(f.key) : ""}</span>
          </button>
        ))}
      </div>

      {!items ? (
        <Skeleton className="h-40 rounded-3xl" />
      ) : shown.length === 0 ? (
        <p className={`${card} p-10 text-center text-sm text-ink-400`}>{filter === "reported" ? "신고된 문제가 없어요." : "문제가 없어요."}</p>
      ) : (
        <ul className={`${card} divide-y divide-ink-100 dark:divide-ink-800`}>
          {shown.map((p) => (
            <li key={p.id} className="flex flex-col gap-2 p-5 sm:flex-row sm:items-start">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-bold text-ink-900 dark:text-ink-50">{p.title}</span>
                  {p.hidden && <span className="rounded-md bg-clay-100 px-1.5 py-0.5 text-[11px] font-bold text-clay-700 dark:bg-clay-950 dark:text-clay-300">숨김</span>}
                  <span className="rounded-md bg-ink-100 px-1.5 py-0.5 text-[11px] font-bold text-ink-500 dark:bg-ink-800">{p.is_public ? "게시판 공개" : "링크만"}</span>
                  {p.reports > 0 && (
                    <span className="inline-flex items-center gap-1 rounded-md bg-mustard-100 px-1.5 py-0.5 text-[11px] font-bold text-mustard-800 dark:bg-mustard-900 dark:text-mustard-200">
                      <Icon name="bell" className="h-3 w-3" />
                      신고 {p.reports}
                    </span>
                  )}
                </div>
                {p.message && <p className="mt-1 whitespace-pre-wrap text-sm text-ink-600 dark:text-ink-300">“{p.message}”</p>}
                <p className="mt-1 text-xs text-ink-400">
                  {p.creator_name} · {p.digit_count}자리 · 도전 {p.players} · 성공 {p.solved} · 좋아요 {p.likes} · {new Date(p.created_at).toLocaleString("ko-KR")}
                </p>
                {p.reasons.length > 0 && (
                  <ul className="mt-2 flex flex-col gap-1 rounded-xl bg-mustard-50 p-2.5 text-xs text-mustard-900 dark:bg-mustard-950/40 dark:text-mustard-200">
                    {p.reasons.map((r, i) => (
                      <li key={i}>· {r}</li>
                    ))}
                  </ul>
                )}
              </div>
              <div className="flex shrink-0 gap-1.5">
                {!p.hidden && (
                  <Link href={`/p/${p.id}`} target="_blank" className="rounded-xl px-3 py-2 text-xs font-semibold text-ink-500 ring-1 ring-ink-200 hover:bg-ink-50 dark:ring-ink-700 dark:hover:bg-ink-800">
                    보기
                  </Link>
                )}
                <button type="button" disabled={lock.pending} onClick={() => toggle(p)} className="rounded-xl px-3 py-2 text-xs font-semibold text-ink-700 ring-1 ring-ink-200 hover:bg-ink-50 disabled:opacity-50 dark:text-ink-200 dark:ring-ink-700 dark:hover:bg-ink-800">
                  {p.hidden ? "숨김 풀기" : "숨기기"}
                </button>
                <button type="button" onClick={() => setToDelete(p)} className="rounded-xl px-3 py-2 text-xs font-semibold text-clay-600 ring-1 ring-clay-200 hover:bg-clay-50 dark:ring-clay-800 dark:hover:bg-clay-950">
                  지우기
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <ConfirmDialog
        open={!!toDelete}
        title="문제를 지울까요?"
        body={<>“{toDelete?.title}” 문제를 완전히 지워요. 되돌릴 수 없어요. 이미 푼 사람들의 기록은 남아요.</>}
        confirmLabel="지우기"
        busy={lock.pending}
        onCancel={() => setToDelete(null)}
        onConfirm={() =>
          lock.run(async () => {
            if (!toDelete) return;
            await deletePuzzle(toDelete.id);
            setItems((list) => list?.filter((x) => x.id !== toDelete.id) ?? null);
            setToDelete(null);
          })
        }
      />
    </div>
  );
}
