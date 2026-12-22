"use client";

import { fmtScore } from "@/lib/puzzle/score";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { deleteGame, fetchAdminGames, setGameHidden, type AdminGame, type HintAmount } from "@/lib/api";
import { fmtDuration } from "@/lib/account";
import { HINT_LEVEL_LABEL } from "@/lib/entry";
import { MIN_DIGITS, MAX_DIGITS } from "@/lib/puzzle/constants";
import { useSubmitLock } from "@/lib/hooks/useSubmitLock";
import { TableSkeleton } from "../feedback/skeletons";
import { ErrorPanel } from "../feedback/ErrorPanel";
import { ConfirmDialog } from "./ConfirmDialog";

type HiddenFilter = "all" | "only" | "none";
const select =
  "h-10 rounded-xl border border-ink-200 bg-paper px-3 text-sm text-ink-700 dark:border-ink-700 dark:bg-ink-900 dark:text-ink-200";

/**
 * 리더보드 관리: 끝난 판 목록에서 부정·이상 기록을 숨기거나(순위에서만 빠짐, 되돌릴 수 있음) 완전히 지운다.
 * 버튼마다 처리 중에는 잠가서 여러 번 눌러도 한 번만 요청한다.
 */
export function LeaderboardManager({ initialHidden = "all" }: { initialHidden?: HiddenFilter }) {
  const [digitCount, setDigitCount] = useState<number | "">("");
  const [level, setLevel] = useState<HintAmount | "">("");
  const [hidden, setHidden] = useState<HiddenFilter>(initialHidden);
  const [q, setQ] = useState("");
  const [query, setQuery] = useState("");
  const [games, setGames] = useState<AdminGame[] | null>(null);
  const [next, setNext] = useState<string | null>(null);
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

  const filters = { digitCount: digitCount || undefined, level: level || undefined, hidden, q: query || undefined };

  useEffect(() => {
    let alive = true;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setGames(null);
    setError(null);
    fetchAdminGames(filters)
      .then((r) => {
        if (!alive) return;
        setGames(r.games);
        setNext(r.nextBefore);
      })
      .catch((e) => alive && setError(e instanceof Error ? e.message : "불러오지 못했어요."));
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [digitCount, level, hidden, query, tick]);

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
        const r = await fetchAdminGames({ ...filters, before: next });
        setGames((list) => [...(list ?? []), ...r.games]);
        setNext(r.nextBefore);
      } catch (e) {
        setNotice(e instanceof Error ? e.message : "더 불러오지 못했어요.");
      }
    });

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2 rounded-3xl border border-ink-200 bg-paper p-4 shadow-sm dark:border-ink-800 dark:bg-ink-900">
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="닉네임 검색"
          maxLength={40}
          className={`${select} min-w-40 flex-1`}
        />
        <select value={digitCount} onChange={(e) => setDigitCount(e.target.value ? Number(e.target.value) : "")} className={select} aria-label="자릿수">
          <option value="">모든 자릿수</option>
          {Array.from({ length: MAX_DIGITS - MIN_DIGITS + 1 }, (_, i) => MIN_DIGITS + i).map((n) => (
            <option key={n} value={n}>
              {n}자리
            </option>
          ))}
        </select>
        <select value={level} onChange={(e) => setLevel(e.target.value as HintAmount | "")} className={select} aria-label="힌트 양">
          <option value="">모든 힌트 양</option>
          {(["few", "normal", "many"] as const).map((l) => (
            <option key={l} value={l}>
              {HINT_LEVEL_LABEL[l]}
            </option>
          ))}
        </select>
        <select value={hidden} onChange={(e) => setHidden(e.target.value as HiddenFilter)} className={select} aria-label="숨김 여부">
          <option value="all">전체</option>
          <option value="none">보이는 기록만</option>
          <option value="only">숨긴 기록만</option>
        </select>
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
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="text-xs font-semibold text-ink-500 dark:text-ink-400">
                <tr>
                  <th className="px-4 py-2">닉네임</th>
                  <th className="px-2 py-2">조건</th>
                  <th className="px-2 py-2 text-right">점수</th>
                  <th className="px-2 py-2 text-right">시간</th>
                  <th className="px-2 py-2 text-right">시도</th>
                  <th className="px-2 py-2 text-right">추가 힌트</th>
                  <th className="px-2 py-2">푼 시각</th>
                  <th className="px-4 py-2 text-right">관리</th>
                </tr>
              </thead>
              <tbody>
                {games.map((g) => {
                  const busy = busyIds.has(g.id);
                  return (
                    <tr key={g.id} className={`border-t border-ink-100 dark:border-ink-800 ${g.hidden ? "bg-ink-50 text-ink-400 dark:bg-ink-950/60" : ""}`}>
                      <td className="max-w-40 truncate px-4 py-2.5 font-semibold">
                        {g.username ? (
                          <Link href={`/u/${encodeURIComponent(g.username)}`} className="hover:underline">
                            {g.nickname}
                          </Link>
                        ) : (
                          g.nickname
                        )}
                        {g.hidden && <span className="ml-1.5 rounded bg-ink-200 px-1.5 py-0.5 text-[11px] font-bold text-ink-600 dark:bg-ink-700 dark:text-ink-300">숨김</span>}
                      </td>
                      <td className="px-2 py-2.5 whitespace-nowrap">
                        {g.digit_count}자리 · {HINT_LEVEL_LABEL[g.hint_level]}
                      </td>
                      <td className="px-2 py-2.5 text-right font-bold tabular-nums">{fmtScore(g.score)}</td>
                      <td className="px-2 py-2.5 text-right tabular-nums">{fmtDuration(g.time_ms)}</td>
                      <td className="px-2 py-2.5 text-right tabular-nums">{g.attempts}</td>
                      <td className="px-2 py-2.5 text-right tabular-nums">{g.extra_hints}</td>
                      <td className="px-2 py-2.5 whitespace-nowrap text-xs">
                        {new Date(g.finished_at).toLocaleString("ko-KR", { month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit" })}
                      </td>
                      <td className="px-4 py-2.5">
                        <div className="flex justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => toggleHidden(g)}
                            disabled={busy}
                            className="h-8 rounded-lg px-3 text-xs font-semibold ring-1 ring-ink-200 hover:bg-ink-50 disabled:opacity-50 dark:ring-ink-700 dark:hover:bg-ink-800"
                          >
                            {busy ? "…" : g.hidden ? "보이기" : "숨기기"}
                          </button>
                          <button
                            type="button"
                            onClick={() => setToDelete(g)}
                            disabled={busy}
                            className="h-8 rounded-lg px-3 text-xs font-semibold text-clay-600 ring-1 ring-clay-200 hover:bg-clay-50 disabled:opacity-50 dark:text-clay-400 dark:ring-clay-800 dark:hover:bg-clay-950"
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
        {next && games && (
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
