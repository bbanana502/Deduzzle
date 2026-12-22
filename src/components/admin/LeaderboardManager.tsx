"use client";

import { fmtScore } from "@/lib/puzzle/score";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { deleteGame, fetchAdminGames, setGameHidden, type AdminGame, type AdminSort, type HintAmount } from "@/lib/api";
import { fmtDuration } from "@/lib/account";
import { HINT_LEVEL_LABEL } from "@/lib/entry";
import { MIN_DIGITS, MAX_DIGITS } from "@/lib/puzzle/constants";
import { useSubmitLock } from "@/lib/hooks/useSubmitLock";
import { TableSkeleton } from "../feedback/skeletons";
import { ErrorPanel } from "../feedback/ErrorPanel";
import { ConfirmDialog } from "./ConfirmDialog";

type HiddenFilter = "all" | "only" | "none";

const DIGITS = Array.from({ length: MAX_DIGITS - MIN_DIGITS + 1 }, (_, i) => MIN_DIGITS + i);
const SORTS: { value: AdminSort; label: string }[] = [
  { value: "score", label: "점수" },
  { value: "time", label: "걸린 시간" },
  { value: "attempts", label: "시도 횟수" },
  { value: "recent", label: "최신순" },
];
const MEDAL = ["bg-mustard-400 text-white", "bg-ink-300 text-white", "bg-clay-300 text-white"];

function Chips<T extends string | number>({ items, value, onChange }: { items: { value: T; label: string }[]; value: T; onChange: (v: T) => void }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {items.map((it) => (
        <button
          key={String(it.value)}
          type="button"
          onClick={() => onChange(it.value)}
          aria-pressed={value === it.value}
          className={`h-9 rounded-full px-3.5 text-sm font-semibold transition active:scale-95 ${
            value === it.value ? "bg-sage-600 text-white shadow-sm" : "bg-ink-100 text-ink-600 hover:bg-ink-200 dark:bg-ink-800 dark:text-ink-300"
          }`}
        >
          {it.label}
        </button>
      ))}
    </div>
  );
}

function Filter({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:gap-3">
      <span className="w-16 shrink-0 text-xs font-bold text-ink-500 dark:text-ink-400">{label}</span>
      {children}
    </div>
  );
}

/**
 * 리더보드 관리: 공개 리더보드처럼 순위로 보면서(자릿수·힌트 양·기준), 끝난 판 목록에서 부정·이상 기록을 숨기거나(순위에서만 빠짐, 되돌릴 수 있음) 완전히 지운다.
 * 버튼마다 처리 중에는 잠가서 여러 번 눌러도 한 번만 요청한다.
 */
export function LeaderboardManager({ initialHidden = "all" }: { initialHidden?: HiddenFilter }) {
  const [digitCount, setDigitCount] = useState<number>(0);
  const [level, setLevel] = useState<HintAmount | "">("");
  const [sort, setSort] = useState<AdminSort>("score");
  const [total, setTotal] = useState(0);
  const [hidden, setHidden] = useState<HiddenFilter>(initialHidden);
  const [q, setQ] = useState("");
  const [query, setQuery] = useState("");
  const [games, setGames] = useState<AdminGame[] | null>(null);
  const [next, setNext] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [tick, setTick] = useState(0);
  const [busyIds, setBusyIds] = useState<Set<string>>(new Set());
  const busyRef = useRef<Set<string>>(new Set());
  const [toDelete, setToDelete] = useState<AdminGame | null>(null);
  const { pending: deleting, run: runDelete } = useSubmitLock();
  const { pending: loadingMore, run: runMore } = useSubmitLock();

  // 닉네임 검색은 타자를 멈춘 뒤에
  useEffect(() => {
    const id = setTimeout(() => setQuery(q.trim()), 300);
    return () => clearTimeout(id);
  }, [q]);

  const filters = { digitCount: digitCount || undefined, level: level || undefined, hidden, q: query || undefined, sort };

  useEffect(() => {
    let alive = true;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setGames(null);
    setError(null);
    fetchAdminGames(filters)
      .then((r) => {
        if (!alive) return;
        setGames(r.games);
        setTotal(r.total);
        setNext(r.nextOffset);
      })
      .catch((e) => alive && setError(e instanceof Error ? e.message : "불러오지 못했어요."));
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [digitCount, level, hidden, query, sort, tick]);

  /** 행 단위 잠금: 같은 기록의 버튼을 연달아 눌러도 요청은 하나 */
  async function withRowLock(id: string, task: () => Promise<void>) {
    if (busyRef.current.has(id)) return;
    busyRef.current.add(id);
    setBusyIds(new Set(busyRef.current));
    try {
      await task();
    } catch (e) {
      setNotice(e instanceof Error ? e.message : "처리하지 못했어요.");
    } finally {
      busyRef.current.delete(id);
      setBusyIds(new Set(busyRef.current));
    }
  }

  const toggleHidden = (g: AdminGame) =>
    withRowLock(g.id, async () => {
      const r = await setGameHidden(g.id, !g.hidden);
      setGames((list) => list?.map((x) => (x.id === g.id ? { ...x, hidden: r.hidden } : x)) ?? null);
      setNotice(`${g.nickname}님의 ${fmtScore(g.score)}점 기록을 ${r.hidden ? "리더보드에서 숨겼어요" : "다시 보이게 했어요"}.`);
    });

  const confirmDelete = () =>
    runDelete(async () => {
      if (!toDelete) return;
      try {
        await deleteGame(toDelete.id);
        setGames((list) => list?.filter((x) => x.id !== toDelete.id) ?? null);
        setNotice(`${toDelete.nickname}님의 기록을 삭제했어요.`);
      } catch (e) {
        setNotice(e instanceof Error ? e.message : "삭제하지 못했어요.");
      }
      setToDelete(null);
    });

  const loadMore = () =>
    runMore(async () => {
      if (!next) return;
      try {
        const r = await fetchAdminGames({ ...filters, offset: next });
        setGames((list) => [...(list ?? []), ...r.games]);
        setNext(r.nextOffset);
      } catch (e) {
        setNotice(e instanceof Error ? e.message : "더 불러오지 못했어요.");
      }
    });

  const metric = (k: AdminSort) => (sort === k ? "font-bold text-sage-700 dark:text-sage-300" : "");

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 rounded-3xl border border-ink-200 bg-paper p-4 shadow-sm sm:p-5 dark:border-ink-800 dark:bg-ink-900">
        <Filter label="자릿수">
          <Chips items={[{ value: 0, label: "전체" }, ...DIGITS.map((n) => ({ value: n, label: `${n}자리` }))]} value={digitCount} onChange={setDigitCount} />
        </Filter>
        <Filter label="힌트 양">
          <Chips
            items={[{ value: "" as HintAmount | "", label: "전체" }, ...(["few", "normal", "many"] as const).map((l) => ({ value: l as HintAmount | "", label: HINT_LEVEL_LABEL[l] }))]}
            value={level}
            onChange={setLevel}
          />
        </Filter>
        <Filter label="순위 기준">
          <Chips items={SORTS} value={sort} onChange={setSort} />
        </Filter>
        <Filter label="상태">
          <Chips
            items={[
              { value: "all" as HiddenFilter, label: "전체" },
              { value: "none" as HiddenFilter, label: "보이는 기록" },
              { value: "only" as HiddenFilter, label: "숨긴 기록" },
            ]}
            value={hidden}
            onChange={setHidden}
          />
        </Filter>
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="닉네임 검색 (순위는 그대로 보여요)"
          maxLength={40}
          className="h-10 rounded-xl border border-ink-200 bg-paper px-3 text-sm text-ink-700 focus:border-sage-500 focus:outline-none dark:border-ink-700 dark:bg-ink-950 dark:text-ink-200"
        />
      </div>

      {notice && (
        <div role="status" className="flex items-center justify-between gap-3 rounded-2xl bg-sage-50 px-4 py-3 text-sm text-sage-800 dark:bg-sage-950/50 dark:text-sage-200">
          {notice}
          <button type="button" onClick={() => setNotice(null)} className="shrink-0 text-sage-600 hover:underline">
            닫기
          </button>
        </div>
      )}

      <div className="overflow-hidden rounded-3xl border border-ink-200 bg-paper shadow-sm dark:border-ink-800 dark:bg-ink-900">
        <div className="flex items-baseline justify-between px-5 pb-1 pt-4">
          <h2 className="text-base font-bold text-ink-800 dark:text-ink-100">
            {digitCount ? `${digitCount}자리` : "전체 자릿수"} · {level ? HINT_LEVEL_LABEL[level] : "전체 힌트 양"} · {SORTS.find((x) => x.value === sort)!.label}
          </h2>
          {games && <span className="text-xs text-ink-400">{total}판</span>}
        </div>
        {error ? (
          <ErrorPanel message={error} onRetry={() => setTick((t) => t + 1)} />
        ) : games === null ? (
          <div role="status" aria-busy="true" aria-label="기록 불러오는 중">
            <TableSkeleton rows={10} />
          </div>
        ) : games.length === 0 ? (
          <p className="p-8 text-center text-sm text-ink-400">조건에 맞는 기록이 없어요.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="text-xs font-semibold text-ink-500 dark:text-ink-400">
                <tr>
                  <th className="w-14 px-4 py-2 text-center">순위</th>
                  <th className="px-2 py-2">닉네임</th>
                  <th className="px-2 py-2">조건</th>
                  <th className={`px-2 py-2 text-right ${metric("score")}`}>점수</th>
                  <th className={`px-2 py-2 text-right ${metric("time")}`}>시간</th>
                  <th className={`px-2 py-2 text-right ${metric("attempts")}`}>시도</th>
                  <th className="px-2 py-2 text-right">힌트</th>
                  <th className={`px-2 py-2 ${metric("recent")}`}>푼 시각</th>
                  <th className="px-4 py-2" />
                </tr>
              </thead>
              <tbody>
                {games.map((g) => {
                  const busy = busyIds.has(g.id);
                  return (
                    <tr key={g.id} className={`group border-t border-ink-100 dark:border-ink-800 ${g.hidden ? "bg-ink-50/80 text-ink-400 dark:bg-ink-950/60" : ""}`}>
                      <td className="px-4 py-2.5 text-center">
                        {g.rank === null ? (
                          <span className="text-xs text-ink-300">—</span>
                        ) : g.rank <= 3 ? (
                          <span className={`inline-flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold ${MEDAL[g.rank - 1]}`}>{g.rank}</span>
                        ) : (
                          <span className="font-bold tabular-nums text-ink-500">{g.rank}</span>
                        )}
                      </td>
                      <td className="max-w-40 truncate px-2 py-2.5 font-semibold">
                        {g.username ? (
                          <Link href={`/u/${encodeURIComponent(g.username)}`} target="_blank" className="hover:underline">
                            {g.nickname}
                          </Link>
                        ) : (
                          g.nickname
                        )}
                        {g.hidden && <span className="ml-1.5 rounded bg-ink-200 px-1.5 py-0.5 text-[11px] font-bold text-ink-600 dark:bg-ink-700 dark:text-ink-300">숨김</span>}
                      </td>
                      <td className="whitespace-nowrap px-2 py-2.5 text-xs text-ink-500">
                        {g.digit_count}자리 · {HINT_LEVEL_LABEL[g.hint_level]}
                      </td>
                      <td className={`px-2 py-2.5 text-right tabular-nums ${metric("score") || "font-semibold"}`}>{fmtScore(g.score)}</td>
                      <td className={`px-2 py-2.5 text-right tabular-nums ${metric("time")}`}>{fmtDuration(g.time_ms)}</td>
                      <td className={`px-2 py-2.5 text-right tabular-nums ${metric("attempts")}`}>{g.attempts}</td>
                      <td className="px-2 py-2.5 text-right tabular-nums">{g.extra_hints}</td>
                      <td className={`whitespace-nowrap px-2 py-2.5 text-xs ${metric("recent")}`}>
                        {new Date(g.finished_at).toLocaleString("ko-KR", { month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit" })}
                      </td>
                      <td className="px-4 py-2.5">
                        <div className="flex justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => toggleHidden(g)}
                            disabled={busy}
                            title={g.hidden ? "리더보드에 다시 보이기" : "리더보드에서 숨기기"}
                            className="h-8 rounded-full px-3 text-xs font-semibold text-ink-500 hover:bg-ink-100 disabled:opacity-50 dark:hover:bg-ink-800"
                          >
                            {busy ? "…" : g.hidden ? "보이기" : "숨기기"}
                          </button>
                          <button
                            type="button"
                            onClick={() => setToDelete(g)}
                            disabled={busy}
                            title="기록 완전히 삭제"
                            className="h-8 rounded-full px-3 text-xs font-semibold text-clay-500 hover:bg-clay-50 disabled:opacity-50 dark:hover:bg-clay-950"
                          >
                            삭제
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        {next !== null && games && (
          <button type="button" onClick={loadMore} disabled={loadingMore} className="w-full border-t border-ink-100 py-3 text-sm font-semibold text-sage-700 hover:bg-ink-50 disabled:opacity-60 dark:border-ink-800 dark:text-sage-300 dark:hover:bg-ink-800">
            {loadingMore ? "불러오는 중..." : "더 보기"}
          </button>
        )}
      </div>

      <ConfirmDialog
        open={!!toDelete}
        title="기록을 삭제할까요?"
        body={
          toDelete && (
            <>
              <b>{toDelete.nickname}</b>님의 {toDelete.digit_count}자리 {fmtScore(toDelete.score)}점 기록과 시도 내역이 완전히 지워져요. 되돌릴 수 없어요.
              <br />
              순위에서만 빼려면 <b>숨기기</b>를 쓰세요.
            </>
          )
        }
        confirmLabel="삭제"
        busy={deleting}
        onConfirm={confirmDelete}
        onCancel={() => !deleting && setToDelete(null)}
      />
    </div>
  );
}
