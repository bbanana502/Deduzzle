"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { fetchAdminDashboard, type AdminDashboard } from "@/lib/api";
import { HINT_LEVEL_LABEL } from "@/lib/entry";
import { INQUIRY_CATEGORY_LABEL, INQUIRY_STATUS_LABEL, inquiryTitle, type InquiryCategory } from "@/lib/inquiry";
import { fmtScore } from "@/lib/puzzle/score";
import { shortDay } from "@/lib/dashboard";
import { ColumnChart, Ring } from "../charts/Charts";
import { AdminSkeleton } from "../feedback/skeletons";
import { ErrorPanel } from "../feedback/ErrorPanel";

const card = "rounded-3xl border border-ink-200 bg-paper p-5 shadow-sm dark:border-ink-800 dark:bg-ink-900";

function Kpi({ icon, label, value, sub, href, alert }: { icon: string; label: string; value: string; sub?: string; href?: string; alert?: boolean }) {
  const inner = (
    <>
      <span className="flex items-center justify-between text-xs font-semibold text-ink-500 dark:text-ink-400">
        {label}
        <span aria-hidden className={`flex h-8 w-8 items-center justify-center rounded-xl text-base ${alert ? "bg-clay-100 dark:bg-clay-950" : "bg-ink-100 dark:bg-ink-800"}`}>
          {icon}
        </span>
      </span>
      <span className={`text-3xl font-bold tabular-nums ${alert ? "text-clay-600 dark:text-clay-400" : "text-ink-900 dark:text-ink-50"}`}>{value}</span>
      {sub && <span className="text-xs text-ink-400">{sub}</span>}
    </>
  );
  const cls = `${card} flex flex-col gap-1.5 !p-4`;
  return href ? (
    <Link href={href} className={`${cls} transition hover:-translate-y-0.5 hover:shadow-md`}>
      {inner}
    </Link>
  ) : (
    <div className={cls}>{inner}</div>
  );
}

/** 관리자 대시보드: 숫자 카드 · 최근 14일 그래프 · 푼 비율 · 자릿수/힌트 양 분포 · 최근 문의 */
export function AdminOverview() {
  const [d, setD] = useState<AdminDashboard | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    let alive = true;
    fetchAdminDashboard()
      .then((r) => alive && setD(r))
      .catch((e) => alive && setError(e instanceof Error ? e.message : "불러오지 못했어요."));
    return () => {
      alive = false;
    };
  }, [tick]);

  if (error)
    return (
      <ErrorPanel
        message={error}
        onRetry={() => {
          setError(null);
          setTick((t) => t + 1);
        }}
      />
    );
  if (!d) return <AdminSkeleton />;

  const k = d.kpis;
  const solveRate = k.games ? k.won / k.games : 0;
  const levelTotal = d.byLevel.few + d.byLevel.normal + d.byLevel.many;
  const sum14 = d.daily.reduce((a, x) => a + x.total, 0);

  return (
    <div className="flex flex-col gap-5">
      {/* 숫자 카드 */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi icon="🎮" label="오늘 시작한 판" value={k.gamesToday.toLocaleString()} sub={`푼 판 ${k.wonToday} · 플레이어 ${k.activeToday}명`} />
        <Kpi icon="👥" label="계정 수" value={k.players.toLocaleString()} sub={`전체 ${k.games.toLocaleString()}판`} />
        <Kpi icon="🏆" label="푼 판 (전체)" value={k.won.toLocaleString()} sub={k.averageScore !== null ? `평균 ${fmtScore(k.averageScore)}점` : undefined} href="/admin/leaderboard" />
        <Kpi icon="💬" label="답변 대기 문의" value={k.openInquiries.toLocaleString()} sub={k.hidden ? `숨긴 기록 ${k.hidden}개` : "숨긴 기록 없음"} href="/admin/inquiries" alert={k.openInquiries > 0} />
      </div>

      {/* 최근 14일 */}
      <section className={card}>
        <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-base font-bold text-ink-800 dark:text-ink-100">최근 14일 게임</h2>
          <span className="flex items-center gap-3 text-xs text-ink-500">
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm" style={{ background: "var(--chart-muted)" }} /> 시작한 판
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm" style={{ background: "var(--chart-1)" }} /> 푼 판
            </span>
            <span className="text-ink-400">· 합계 {sum14}판</span>
          </span>
        </div>
        <ColumnChart
          data={d.daily.map((x) => ({ label: shortDay(x.day), hint: x.day, value: x.won, total: x.total }))}
          height={200}
          unit="판"
          valueLabel="푼 판"
          totalLabel="시작"
        />
      </section>

      <div className="grid gap-5 lg:grid-cols-[1fr_1.4fr]">
        {/* 푼 비율 + 힌트 양 */}
        <section className={`${card} flex flex-col gap-4`}>
          <h2 className="text-base font-bold text-ink-800 dark:text-ink-100">끝까지 푼 비율</h2>
          <div className="flex items-center gap-5">
            <Ring value={solveRate} label="푼 비율" size={108} />
            <p className="text-sm leading-relaxed text-ink-500">
              시작한 {k.games.toLocaleString()}판 중<br />
              <b className="text-ink-800 dark:text-ink-100">{k.won.toLocaleString()}판</b>을 끝까지 풀었어요.
            </p>
          </div>
          <div className="flex flex-col gap-2">
            <h3 className="text-xs font-bold text-ink-500">힌트 양별 푼 판</h3>
            {(["few", "normal", "many"] as const).map((l) => {
              const v = d.byLevel[l];
              const pct = levelTotal ? v / levelTotal : 0;
              return (
                <div key={l} className="flex items-center gap-3 text-sm">
                  <span className="w-20 shrink-0 text-ink-600 dark:text-ink-300">{HINT_LEVEL_LABEL[l]}</span>
                  <span className="h-2.5 flex-1 overflow-hidden rounded-full" style={{ background: "var(--chart-muted)" }}>
                    <span className="block h-full rounded-full" style={{ width: `${pct * 100}%`, background: "var(--chart-1)" }} />
                  </span>
                  <span className="w-16 shrink-0 text-right tabular-nums text-ink-500">
                    {v} · {Math.round(pct * 100)}%
                  </span>
                </div>
              );
            })}
          </div>
        </section>

        {/* 자릿수별 */}
        <section className={card}>
          <h2 className="mb-3 text-base font-bold text-ink-800 dark:text-ink-100">자릿수별 푼 판</h2>
          {d.byDigits.length ? (
            <ColumnChart data={d.byDigits.map((x) => ({ label: `${x.digits}자리`, value: x.count }))} height={200} unit="판" valueLabel="푼 판" />
          ) : (
            <p className="text-sm text-ink-400">아직 푼 판이 없어요.</p>
          )}
        </section>
      </div>

      {/* 최근 문의 */}
      <section className={card}>
        <div className="mb-2 flex items-baseline justify-between">
          <h2 className="text-base font-bold text-ink-800 dark:text-ink-100">최근 문의</h2>
          <Link href="/admin/inquiries" className="text-xs font-semibold text-sage-700 hover:underline dark:text-sage-300">
            문의 목록 →
          </Link>
        </div>
        {d.recentInquiries.length === 0 ? (
          <p className="text-sm text-ink-400">아직 문의가 없어요.</p>
        ) : (
          <ul className="flex flex-col">
            {d.recentInquiries.map((q) => (
              <li key={q.id} className="flex items-center gap-3 border-t border-ink-100 py-2.5 first:border-t-0 dark:border-ink-800">
                <span
                  className={`w-16 shrink-0 rounded-full px-2 py-0.5 text-center text-[11px] font-bold ${
                    q.status === "open" ? "bg-clay-100 text-clay-700 dark:bg-clay-950 dark:text-clay-300" : "bg-ink-100 text-ink-500 dark:bg-ink-800"
                  }`}
                >
                  {INQUIRY_STATUS_LABEL[q.status]}
                </span>
                <span className="min-w-0 flex-1 truncate text-sm font-semibold text-ink-800 dark:text-ink-100">{inquiryTitle(q)}</span>
                <span className="shrink-0 text-xs text-ink-400">{INQUIRY_CATEGORY_LABEL[q.category as InquiryCategory]}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
