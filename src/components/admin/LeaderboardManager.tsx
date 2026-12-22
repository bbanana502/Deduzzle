"use client";

import { fmtScore } from "@/lib/puzzle/score";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { deleteGame, fetchAdminGames, setGameHidden, type AdminGame, type HintAmount, type LeaderboardSort } from "@/lib/api";
import { Chips, DIGITS, LEVELS, LEVEL_SHORT, MEDAL, SORTS } from "../LeaderboardView";
import { fmtDuration } from "@/lib/account";
import { useSubmitLock } from "@/lib/hooks/useSubmitLock";
import { TableSkeleton } from "../feedback/skeletons";
import { ErrorPanel } from "../feedback/ErrorPanel";
import { ConfirmDialog } from "./ConfirmDialog";

type HiddenFilter = "all" | "only" | "none";
type Sort = LeaderboardSort | "recent";

// 공개 리더보드(/leaderboard)와 같은 카테고리·문구 + 관리용 "최신순"
const ADMIN_SORTS: { value: Sort; label: string; rule: string }[] = [
  ...SORTS,
  { value: "recent", label: "최신순", rule: "최근에 푼 순 (순위 없음)" },
];
const HIDDEN_CHIPS: { value: HiddenFilter; label: string }[] = [
  { value: "all", label: "전체" },
  { value: "none", label: "보이는 기록" },
  { value: "only", label: "숨긴 기록" },
];

/**
 * 리더보드 관리: 공개 리더보드처럼 순위로 보면서(자릿수·힌트 양·기준), 끝난 판 목록에서 부정·이상 기록을 숨기거나(순위에서만 빠짐, 되돌릴 수 있음) 완전히 지운다.
 * 버튼마다 처리 중에는 잠가서 여러 번 눌러도 한 번만 요청한다.
 */
export function LeaderboardManager({ initialHidden = "all" }: { initialHidden?: HiddenFilter }) {
  const [digitCount, setDigitCount] = useState<number>(0);
  const [level, setLevel] = useState<HintAmount | "all">("all");
  const [sort, setSort] = useState<Sort>("score");
  const [bestOnly, setBestOnly] = useState(false);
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

  const filters = { digitCount: digitCount || undefined, level: level === "all" ? undefined : level, hidden, q: query || undefined, sort, bestOnly };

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
  }, [digitCount, level, hidden, query, sort, bestOnly, tick]);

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

  const hi = (k: Sort) => (sort === k ? "font-bold text-sage-700 dark:text-sage-300" : "text-ink-600 dark:text-ink-300");
  const showCondition = digitCount === 0 || level === "all";
  const label = "text-sm font-bold text-ink-700 dark:text-ink-200";

  return (
    <div className="flex flex-col gap-5">
      {/* 공개 리더보드와 같은 카테고리 */}
      <div className="flex flex-col gap-4 rounded-3xl border border-ink-200 bg-paper p-4 shadow-sm sm:p-5 dark:border-ink-800 dark:bg-ink-900">
        <div className="flex flex-col gap-2">
          <span className={label}>자릿수</span>
          <Chips items={[{ value: 0, label: "전체" }, ...DIGITS.map((n) => ({ value: n, label: `${n}자리` }))]} value={digitCount} onChange={setDigitCount} />
        </div>
        <div className="flex flex-col gap-2">
          <span className={label}>힌트 양</span>
          <Chips items={LEVELS} value={level} onChange={setLevel} />
        </div>
        <div className="flex flex-col gap-2">
          <span className={label}>순위 기준</span>
          <Chips items={ADMIN_SORTS} value={sort} onChange={setSort} />
          <p className="text-xs text-ink-500 dark:text-ink-400">{ADMIN_SORTS.find((x) => x.value === sort)!.rule}</p>
        </div>
        <label className="flex cursor-pointer items-center gap-2 text-sm text-ink-600 dark:text-ink-300">
          <input type="checkbox" checked={bestOnly} onChange={(e) => setBestOnly(e.target.checked)} className="h-4 w-4 accent-sage-600" />
          플레이어마다 가장 좋은 기록 하나만 (공개 리더보드 기본 보기)
        </label>

        {/* 관리자만 */}
        <div className="flex flex-col gap-3 border-t border-dashed border-ink-200 pt-4 dark:border-ink-700">
          <div className="flex flex-col gap-2">
            <span className={label}>
              숨김 상태 <span className="ml-1 rounded bg-clay-100 px-1.5 py-0.5 text-[11px] font-bold text-clay-700">관리자</span>
            </span>
            <Chips items={HIDDEN_CHIPS} value={hidden} onChange={setHidden} />
          </div>
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="닉네임 검색 (순위는 그대로 보여요)"
            maxLength={40}
            className="h-10 rounded-xl border border-ink-200 bg-paper px-3 text-sm text-ink-700 focus:border-sage-500 focus:outline-none dark:border-ink-700 dark:bg-ink-950 dark:text-ink-200"
          />
        </div>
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
            {digitCount ? `${digitCount}자리` : "전체 자릿수"} · {level === "all" ? "전체 힌트 양" : LEVELS.find((l) => l.value === level)!.label}
          </h2>
          {games && <span className="text-xs text-ink-400">{total}{bestOnly ? "명" : "판"}</span>}
        </div>
        {error ? (
          <ErrorPanel message={error} onRetry={() => setTick((t) => t + 1)} />
        ) : games === null ? (
          <div role="status" aria-busy="true" aria-label="기록 불러오는 중" className="pb-4">
            <TableSkeleton rows={10} />
          </div>
        ) : games.length === 0 ? (
          <p className="p-6 text-center text-sm text-ink-400">아직 이 조건의 기록이 없어요.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-[15px]">
              <thead className="text-xs font-semibold text-ink-500 dark:text-ink-400">
                <tr>
                  <th className="w-14 px-4 py-2 text-center">순위</th>
                  <th className="px-2 py-2">닉네임</th>
                  {showCondition && <th className="px-2 py-2">조건</th>}
                  <th className="px-2 py-2 text-right">점수</th>
                  <th className="px-2 py-2 text-right">걸린 시간</th>
                  <th className="px-2 py-2 text-right">시도</th>
                  <th className="px-2 py-2 text-right">추가 힌트</th>
                  <th className="px-2 py-2 pr-4 text-right">관리</th>
                </tr>
              </thead>
              <tbody>
                {games.map((g) => {
                  const busy = busyIds.has(g.id);
                  return (
                    <tr key={g.id} className={`border-t border-ink-100 dark:border-ink-800 ${g.hidden ? "bg-ink-50/80 opacity-60 dark:bg-ink-950/60" : ""}`}>
                      <td className={`px-4 py-3 text-center font-bold ${g.rank !== null && g.rank <= 3 ? MEDAL[g.rank - 1] : "text-ink-500"}`}>{g.rank ?? "—"}</td>
                      <td className="max-w-44 truncate px-2 py-3 font-semibold text-ink-800 dark:text-ink-100">
                        {g.username ? (
                          <Link href={`/u/${encodeURIComponent(g.username)}`} target="_blank" className="hover:text-sage-600 hover:underline">
                            {g.nickname}
                          </Link>
                        ) : (
                          g.nickname
                        )}
                        {g.hidden && <span className="ml-1.5 rounded-md bg-ink-200 px-1.5 py-0.5 text-[11px] font-bold text-ink-600 dark:bg-ink-700 dark:text-ink-300">숨김</span>}
                      </td>
                      {showCondition && (
                        <td className="whitespace-nowrap px-2 py-3 text-xs text-ink-500 dark:text-ink-400">
                          {g.digit_count}자리 · 힌트 {LEVEL_SHORT[g.hint_level] ?? "적음"}
                        </td>
                      )}
                      <td className={`px-2 py-3 text-right tabular-nums ${hi("score")}`}>{fmtScore(g.score)}점</td>
                      <td className={`px-2 py-3 text-right tabular-nums ${hi("time")}`}>{fmtDuration(g.time_ms)}</td>
                      <td className={`px-2 py-3 text-right tabular-nums ${hi("attempts")}`}>{g.attempts}회</td>
                      <td className="px-2 py-3 text-right tabular-nums text-ink-500">{g.extra_hints}개</td>
                      <td className="px-2 py-3 pr-4">
                        <div className="flex justify-end gap-0.5 text-xs font-semibold">
                          <a href={`/g/${g.id}`} target="_blank" rel="noopener" className="rounded-full px-2.5 py-1.5 text-sage-700 hover:bg-sage-50 dark:text-sage-300 dark:hover:bg-ink-800">
                            기록
                          </a>
                          <button type="button" onClick={() => toggleHidden(g)} disabled={busy} className="rounded-full px-2.5 py-1.5 text-ink-500 hover:bg-ink-100 disabled:opacity-50 dark:hover:bg-ink-800">
                            {busy ? "…" : g.hidden ? "보이기" : "숨기기"}
                          </button>
                          <button type="button" onClick={() => setToDelete(g)} disabled={busy} className="rounded-full px-2.5 py-1.5 text-clay-500 hover:bg-clay-50 disabled:opacity-50 dark:hover:bg-clay-950">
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
