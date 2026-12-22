"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { deleteGame, fetchAdminAccount, setGameHidden, type AdminAccountDetail } from "@/lib/api";
import { fmtScore } from "@/lib/puzzle/score";
import { fmtDuration } from "@/lib/account";
import { HINT_LEVEL_LABEL } from "@/lib/entry";
import { useSubmitLock } from "@/lib/hooks/useSubmitLock";
import { ProfileCharts } from "../account/ProfileDashboard";
import { Icon, type IconName } from "../icons/Icon";
import { Skeleton } from "../feedback/Skeleton";
import { ErrorPanel } from "../feedback/ErrorPanel";
import { ConfirmDialog } from "./ConfirmDialog";

const card = "rounded-3xl border border-ink-200 bg-paper shadow-sm dark:border-ink-800 dark:bg-ink-900";
const SOURCE: Record<string, string> = { daily: "오늘의 퍼즐", challenge: "친구 도전", custom: "만든 문제" };
type Game = AdminAccountDetail["games"][number];

function Stat({ icon, label, value, i }: { icon: IconName; label: string; value: string; i: number }) {
  return (
    <div className={`${card} fade-up flex flex-col gap-1 p-4`} style={{ "--d": `${i * 40}ms` } as React.CSSProperties}>
      <span className="flex items-center gap-1.5 text-xs font-semibold text-ink-500">
        <Icon name={icon} className="h-3.5 w-3.5" />
        {label}
      </span>
      <span className="text-xl font-bold tabular-nums text-ink-900 dark:text-ink-50">{value}</span>
    </div>
  );
}

/** 관리자: 계정 하나의 기록 (일반 플레이 화면으로 넘어가지 않고 관리자 화면 안에서) */
export function AccountDetail({ id }: { id: string }) {
  const [data, setData] = useState<AdminAccountDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [tick, setTick] = useState(0);
  const [filter, setFilter] = useState<"all" | "won" | "playing" | "hidden">("all");
  const [toDelete, setToDelete] = useState<Game | null>(null);
  const lock = useSubmitLock();

  useEffect(() => {
    let alive = true;
    fetchAdminAccount(id)
      .then((r) => alive && setData(r))
      .catch((e) => alive && setError(e instanceof Error ? e.message : "불러오지 못했어요."));
    return () => {
      alive = false;
    };
  }, [id, tick]);

  const back = (
    <Link href="/admin/accounts" className="inline-flex w-fit items-center gap-1 text-sm font-semibold text-ink-500 transition hover:-translate-x-0.5 hover:text-ink-800 dark:hover:text-ink-200">
      <Icon name="arrowRight" className="h-4 w-4 rotate-180" />
      계정 관리
    </Link>
  );
  if (error) return <div className="flex flex-col gap-4">{back}<div className={`${card} p-6`}><ErrorPanel message={error} onRetry={() => { setError(null); setTick((t) => t + 1); }} /></div></div>;
  if (!data)
    return (
      <div className="flex flex-col gap-4" role="status" aria-busy="true">
        {back}
        <Skeleton className="h-24 rounded-3xl" />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-20 rounded-3xl" />)}
        </div>
        <Skeleton className="h-64 rounded-3xl" />
      </div>
    );

  const { account: a, stats: s, games } = data;
  const name = a.username ?? a.nickname ?? (a.kind === "guest" ? "게스트" : "이름 없음");
  const shown = games.filter((g) => (filter === "won" ? g.status === "won" : filter === "playing" ? g.status !== "won" : filter === "hidden" ? g.hidden : true));

  const toggleHidden = (g: Game) =>
    lock.run(async () => {
      const r = await setGameHidden(g.id, !g.hidden);
      setData((d) => (d ? { ...d, games: d.games.map((x) => (x.id === g.id ? { ...x, hidden: r.hidden } : x)) } : d));
    });

  return (
    <div className="flex flex-col gap-5">
      {back}
      <section className={`${card} fade-up flex flex-wrap items-center gap-x-6 gap-y-3 p-5 sm:p-6`}>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="truncate text-2xl font-bold text-ink-900 dark:text-ink-50">{name}</h1>
            <span className={`rounded-md px-2 py-0.5 text-xs font-bold ${a.kind === "google" ? "bg-sage-100 text-sage-800 dark:bg-sage-900 dark:text-sage-200" : "bg-ink-100 text-ink-500 dark:bg-ink-800"}`}>
              {a.kind === "google" ? "Google 계정" : "게스트"}
            </span>
            {a.isMe && <span className="rounded-md bg-clay-100 px-2 py-0.5 text-xs font-bold text-clay-700">지금 관리자 로그인</span>}
          </div>
          <p className="mt-1 text-sm text-ink-500">{a.email ?? "로그인 안 한 임시 계정"}</p>
        </div>
        <dl className="grid grid-cols-2 gap-x-6 gap-y-1 text-sm sm:grid-cols-4">
          <dt className="text-ink-400">만든 날</dt>
          <dd className="tabular-nums text-ink-700 dark:text-ink-200">{new Date(a.createdAt).toLocaleDateString("ko-KR")}</dd>
          <dt className="text-ink-400">마지막 로그인</dt>
          <dd className="tabular-nums text-ink-700 dark:text-ink-200">{a.lastSignInAt ? new Date(a.lastSignInAt).toLocaleDateString("ko-KR") : "—"}</dd>
          <dt className="text-ink-400">문의</dt>
          <dd className="tabular-nums text-ink-700 dark:text-ink-200">{a.inquiries}건</dd>
          <dt className="text-ink-400">만든 문제</dt>
          <dd className="tabular-nums text-ink-700 dark:text-ink-200">{a.puzzles}개</dd>
        </dl>
      </section>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat i={0} icon="game" label="시작한 판" value={`${s.played}판`} />
        <Stat i={1} icon="check" label="푼 판" value={`${s.solved}판`} />
        <Stat i={2} icon="trophy" label="총점" value={fmtScore(s.totalScore)} />
        <Stat i={3} icon="star" label="최고 점수" value={fmtScore(s.best)} />
        <Stat i={4} icon="chart" label="평균 점수" value={fmtScore(s.average)} />
        <Stat i={5} icon="bolt" label="가장 빨리 푼 판" value={s.fastestMs ? fmtDuration(s.fastestMs) : "—"} />
        <Stat i={6} icon="flame" label="연속으로 푼 날" value={`${s.streak}일`} />
        <Stat i={7} icon="target" label="한 번에 맞힘" value={`${s.oneShots}판`} />
      </div>

      {s.solved > 0 && <ProfileCharts s={s} />}

      <section className={`${card} fade-up overflow-hidden`} style={{ "--d": "120ms" } as React.CSSProperties}>
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 pb-3 pt-5 sm:px-6">
          <h2 className="text-base font-bold text-ink-800 dark:text-ink-100">
            게임 기록 <span className="text-sm font-medium text-ink-400">{games.length}판{games.length >= 300 ? " (최근 300판)" : ""}</span>
          </h2>
          <div className="flex gap-1 rounded-xl bg-ink-100 p-1 dark:bg-ink-800">
            {(["all", "won", "playing", "hidden"] as const).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setFilter(f)}
                aria-pressed={filter === f}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${filter === f ? "bg-paper text-ink-900 shadow-sm dark:bg-ink-900 dark:text-ink-50" : "text-ink-500"}`}
              >
                {{ all: "전체", won: "푼 판", playing: "미완료", hidden: "숨김" }[f]}
              </button>
            ))}
          </div>
        </div>
        {shown.length === 0 ? (
          <p className="px-6 pb-8 pt-4 text-center text-sm text-ink-400">기록이 없어요.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-sm">
              <thead className="bg-ink-50 text-left text-xs font-semibold text-ink-500 dark:bg-ink-800/60">
                <tr>
                  <th className="px-5 py-2.5 sm:px-6">언제</th>
                  <th className="px-2 py-2.5">문제</th>
                  <th className="px-2 py-2.5 text-right">점수</th>
                  <th className="px-2 py-2.5 text-right">걸린 시간</th>
                  <th className="px-2 py-2.5 text-right">시도</th>
                  <th className="px-5 py-2.5 text-right sm:px-6" />
                </tr>
              </thead>
              <tbody>
                {shown.map((g) => (
                  <tr key={g.id} className={`border-t border-ink-100 align-middle dark:border-ink-800 ${g.hidden ? "opacity-60" : ""}`}>
                    <td className="whitespace-nowrap px-5 py-3 text-xs tabular-nums text-ink-500 sm:px-6">{new Date(g.created_at).toLocaleString("ko-KR", { month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit" })}</td>
                    <td className="px-2 py-3">
                      <span className="font-semibold text-ink-800 dark:text-ink-100">{g.digit_count}자리 · {HINT_LEVEL_LABEL[g.hint_level]}</span>
                      <span className="ml-1.5 inline-flex gap-1 align-middle">
                        {g.source && <span className="rounded bg-ink-100 px-1.5 py-0.5 text-[10px] font-bold text-ink-500 dark:bg-ink-800">{SOURCE[g.source]}</span>}
                        {g.status !== "won" && <span className="rounded bg-mustard-100 px-1.5 py-0.5 text-[10px] font-bold text-mustard-800">미완료</span>}
                        {g.hidden && <span className="rounded bg-clay-100 px-1.5 py-0.5 text-[10px] font-bold text-clay-700">숨김</span>}
                      </span>
                    </td>
                    <td className="px-2 py-3 text-right font-bold tabular-nums text-sage-700 dark:text-sage-300">{g.status === "won" ? fmtScore(g.score) : "—"}</td>
                    <td className="px-2 py-3 text-right tabular-nums text-ink-500">{g.time_ms ? fmtDuration(g.time_ms) : "—"}</td>
                    <td className="px-2 py-3 text-right tabular-nums text-ink-500">{g.status === "won" ? `${g.attempts}회` : "—"}</td>
                    <td className="whitespace-nowrap px-5 py-3 text-right sm:px-6">
                      {g.status === "won" && (
                        <button type="button" disabled={lock.pending} onClick={() => toggleHidden(g)} className="rounded-full px-3 py-1.5 text-xs font-semibold text-ink-600 hover:bg-ink-100 disabled:opacity-50 dark:text-ink-300 dark:hover:bg-ink-800">
                          {g.hidden ? "다시 보이기" : "숨기기"}
                        </button>
                      )}
                      <button type="button" onClick={() => setToDelete(g)} className="rounded-full px-3 py-1.5 text-xs font-semibold text-clay-500 hover:bg-clay-50 dark:hover:bg-clay-950">
                        삭제
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <ConfirmDialog
        open={!!toDelete}
        title="이 기록을 삭제할까요?"
        body="게임 기록과 시도 기록이 모두 지워져요. 되돌릴 수 없어요."
        confirmLabel="삭제"
        busy={lock.pending}
        onCancel={() => setToDelete(null)}
        onConfirm={() =>
          lock.run(async () => {
            if (!toDelete) return;
            await deleteGame(toDelete.id);
            setToDelete(null);
            setTick((t) => t + 1);
          })
        }
      />
    </div>
  );
}
