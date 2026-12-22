"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { fetchBoard, type BoardItem, type BoardSort } from "@/lib/api";
import { HINT_LEVEL_LABEL } from "@/lib/entry";
import { Icon } from "../icons/Icon";
import { KIND_META, LEVEL_NAME, NUMBER_META } from "@/lib/variants/meta";
import { VARIANT_KINDS, type VariantKind, type VariantLevel } from "@/lib/variants/common";

const KINDS: { key: string; label: string }[] = [{ key: "all", label: "전체" }, { key: "number", label: NUMBER_META.title }, ...VARIANT_KINDS.map((k) => ({ key: k, label: KIND_META[k].title }))];
import { Skeleton } from "../feedback/Skeleton";
import { ErrorPanel } from "../feedback/ErrorPanel";

const SORTS: { key: BoardSort; label: string }[] = [
  { key: "popular", label: "인기" },
  { key: "new", label: "최신" },
  { key: "hard", label: "어려운" },
  { key: "easy", label: "쉬운" },
];
const DIGITS = [0, 3, 4, 5, 6, 7, 8];
const pill = (on: boolean) =>
  `shrink-0 rounded-full px-3.5 py-1.5 text-sm font-semibold transition ${on ? "bg-ink-900 text-white dark:bg-ink-50 dark:text-ink-900" : "text-ink-500 ring-1 ring-ink-200 hover:bg-ink-50 dark:text-ink-400 dark:ring-ink-700 dark:hover:bg-ink-800"}`;

function ago(iso: string) {
  const m = Math.floor((Date.now() - Date.parse(iso)) / 60_000);
  if (m < 60) return `${Math.max(1, m)}분 전`;
  if (m < 1440) return `${Math.floor(m / 60)}시간 전`;
  if (m < 43200) return `${Math.floor(m / 1440)}일 전`;
  return new Date(iso).toLocaleDateString("ko-KR");
}

/** 문제 게시판: 공개로 올린 문제 목록 (정렬 · 자릿수 · 제목 검색 · 쪽 넘기기) */
export function PuzzleBoard() {
  const [sort, setSort] = useState<BoardSort>("popular");
  const [kind, setKind] = useState("all");
  const [digits, setDigits] = useState(0);
  const [q, setQ] = useState("");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [data, setData] = useState<{ items: BoardItem[]; total: number; pages: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    const id = setTimeout(() => {
      setQuery(q.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(id);
  }, [q]);

  useEffect(() => {
    let alive = true;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setError(null);
    fetchBoard({ sort, kind, digits: kind === "number" ? digits || undefined : undefined, q: query || undefined, page })
      .then((r) => alive && setData(r))
      .catch((e) => alive && setError(e instanceof Error ? e.message : "불러오지 못했어요."));
    return () => {
      alive = false;
    };
  }, [sort, kind, digits, query, page, tick]);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-ink-500">사람들이 낸 문제예요. 힌트만으로 비밀 숫자를 맞혀 보세요.</p>
        <Link href="/make" className="inline-flex h-10 items-center gap-1.5 rounded-full bg-sage-600 px-4 text-sm font-bold text-white shadow-sm hover:bg-sage-500">
          <Icon name="addBox" className="h-4 w-4" strokeWidth={2.25} />
          문제 올리기
        </Link>
      </div>

      <div className="flex flex-col gap-3 rounded-3xl border border-ink-200 bg-paper p-4 shadow-sm dark:border-ink-800 dark:bg-ink-900">
        <div className="flex gap-1 rounded-2xl bg-ink-100 p-1 dark:bg-ink-800" role="tablist" aria-label="정렬">
          {SORTS.map((s) => (
            <button
              key={s.key}
              type="button"
              role="tab"
              aria-selected={sort === s.key}
              onClick={() => {
                setSort(s.key);
                setPage(1);
              }}
              className={`flex-1 rounded-xl py-2 text-sm font-semibold transition ${sort === s.key ? "bg-paper text-ink-900 shadow-sm dark:bg-ink-900 dark:text-ink-50" : "text-ink-500 hover:text-ink-800 dark:text-ink-400"}`}
            >
              {s.label}
            </button>
          ))}
        </div>
        <div className="flex gap-1.5 overflow-x-auto pb-0.5">
          {KINDS.map((k) => (
            <button
              key={k.key}
              type="button"
              aria-pressed={kind === k.key}
              onClick={() => {
                setKind(k.key);
                setDigits(0);
                setPage(1);
              }}
              className={pill(kind === k.key)}
            >
              {k.label}
            </button>
          ))}
        </div>
        {kind === "number" && (
        <div className="fade-up flex gap-1.5 overflow-x-auto pb-0.5">
          {DIGITS.map((d) => (
            <button
              key={d}
              type="button"
              aria-pressed={digits === d}
              onClick={() => {
                setDigits(d);
                setPage(1);
              }}
              className={pill(digits === d)}
            >
              {d ? `${d}자리` : "모든 자릿수"}
            </button>
          ))}
        </div>
        )}
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          maxLength={40}
          placeholder="문제 제목 검색"
          aria-label="문제 제목 검색"
          className="h-11 rounded-2xl border-2 border-ink-200 bg-paper px-4 text-[15px] focus:border-sage-500 focus:outline-none dark:border-ink-700 dark:bg-ink-950"
        />
      </div>

      {error ? (
        <div className="rounded-3xl border border-ink-200 bg-paper p-6 dark:border-ink-800 dark:bg-ink-900">
          <ErrorPanel message={error} onRetry={() => setTick((t) => t + 1)} />
        </div>
      ) : !data ? (
        <div className="grid gap-3 sm:grid-cols-2" role="status" aria-busy="true">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-32 rounded-3xl" />
          ))}
        </div>
      ) : data.items.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-3xl border border-dashed border-ink-300 p-10 text-center dark:border-ink-700">
          <Icon name="puzzle" className="h-8 w-8 text-ink-300" />
          <p className="text-sm text-ink-500">{query || digits || kind !== "all" ? "조건에 맞는 문제가 없어요." : "아직 올라온 문제가 없어요. 첫 문제를 올려 보세요!"}</p>
        </div>
      ) : (
        <>
          <ul className="grid gap-3 sm:grid-cols-2">
            {data.items.map((p) => (
              <li key={p.id}>
                <Link
                  href={`/p/${p.id}`}
                  className="flex h-full flex-col gap-3 rounded-3xl border border-ink-200 bg-paper p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md dark:border-ink-800 dark:bg-ink-900"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h2 className="truncate text-lg font-bold text-ink-900 dark:text-ink-50">{p.title}</h2>
                      <p className="text-xs text-ink-400">
                        {p.creatorName} · {ago(p.createdAt)}
                      </p>
                    </div>
                    {p.myStatus === "won" ? (
                      <span className="shrink-0 rounded-full bg-sage-100 px-2.5 py-1 text-xs font-bold text-sage-800 dark:bg-sage-900 dark:text-sage-200">풀었음</span>
                    ) : p.myStatus ? (
                      <span className="shrink-0 rounded-full bg-mustard-100 px-2.5 py-1 text-xs font-bold text-mustard-800 dark:bg-mustard-900 dark:text-mustard-200">푸는 중</span>
                    ) : null}
                  </div>
                  <div className="flex flex-wrap gap-1.5 text-xs font-semibold">
                    <span className="rounded-lg bg-sage-50 px-2 py-1 text-sage-800 dark:bg-sage-950 dark:text-sage-200">{p.kind === "number" ? NUMBER_META.title : KIND_META[p.kind as VariantKind]?.title}</span>
                    {p.kind === "number" ? (
                      <>
                        <span className="rounded-lg bg-ink-100 px-2 py-1 text-ink-600 dark:bg-ink-800 dark:text-ink-300">{p.digitCount}자리</span>
                        <span className="rounded-lg bg-ink-100 px-2 py-1 text-ink-600 dark:bg-ink-800 dark:text-ink-300">{HINT_LEVEL_LABEL[p.hintLevel]}</span>
                      </>
                    ) : (
                      <span className="rounded-lg bg-ink-100 px-2 py-1 text-ink-600 dark:bg-ink-800 dark:text-ink-300">{LEVEL_NAME[p.hintLevel as unknown as VariantLevel]}</span>
                    )}
                  </div>
                  <div className="mt-auto flex items-center gap-4 text-sm text-ink-500 tabular-nums">
                    <span className="inline-flex items-center gap-1">
                      <Icon name="users" className="h-4 w-4" />
                      {p.players}
                    </span>
                    <span>성공률 {p.solveRate === null ? "—" : `${Math.round(p.solveRate * 100)}%`}</span>
                    <span className={`ml-auto inline-flex items-center gap-1 ${p.liked ? "text-clay-600 dark:text-clay-300" : ""}`}>
                      <Heart filled={p.liked} />
                      {p.likes}
                    </span>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
          {data.pages > 1 && (
            <nav className="flex items-center justify-center gap-3" aria-label="쪽">
              <button type="button" disabled={page <= 1} onClick={() => setPage((p) => p - 1)} className={pill(false) + " disabled:opacity-40"}>
                이전
              </button>
              <span className="text-sm tabular-nums text-ink-500">
                {page} / {data.pages}
              </span>
              <button type="button" disabled={page >= data.pages} onClick={() => setPage((p) => p + 1)} className={pill(false) + " disabled:opacity-40"}>
                다음
              </button>
            </nav>
          )}
        </>
      )}
    </div>
  );
}

export function Heart({ filled, className = "h-4 w-4" }: { filled?: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={`${className} stroke-current stroke-2 [stroke-linejoin:round] ${filled ? "fill-current" : "fill-none"}`}>
      <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z" />
    </svg>
  );
}
