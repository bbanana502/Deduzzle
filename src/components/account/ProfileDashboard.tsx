"use client";

import type { ProfileStats } from "@/lib/account";
import { fmtDuration } from "@/lib/account";
import { fmtScore } from "@/lib/puzzle/score";
import { shortDay } from "@/lib/dashboard";
import { ColumnChart, LineChart, Ring } from "../charts/Charts";

const card = "rounded-3xl border border-ink-200 bg-paper p-5 shadow-sm sm:p-6 dark:border-ink-800 dark:bg-ink-900";

function Kpi({ icon, label, value, sub }: { icon: string; label: string; value: string; sub?: string }) {
  return (
    <div className="flex flex-col gap-1 rounded-2xl bg-ink-50 px-4 py-3 dark:bg-ink-800/60">
      <span className="flex items-center gap-1.5 text-xs font-semibold text-ink-500 dark:text-ink-400">
        <span aria-hidden>{icon}</span>
        {label}
      </span>
      <span className="text-xl font-bold tabular-nums text-ink-800 dark:text-ink-100">{value}</span>
      {sub && <span className="text-[11px] text-ink-400">{sub}</span>}
    </div>
  );
}

/** 프로필 대시보드: 큰 숫자 · 점수 추이 · 최근 14일 · 푼 비율 · 트로피 */
export function ProfileDashboard({ s }: { s: ProfileStats }) {
  const earned = s.trophies.filter((t) => t.earned).length;
  return (
    <>
      {/* 큰 숫자 */}
      <div className="grid gap-3 sm:grid-cols-[1.3fr_1fr]">
        <div className="flex items-center gap-4 rounded-2xl bg-gradient-to-br from-sage-600 to-sage-800 px-5 py-4 text-white shadow-sm">
          <span aria-hidden className="text-4xl">🏆</span>
          <div className="min-w-0">
            <p className="text-xs font-semibold text-white/75">총 점수</p>
            <p className="text-3xl font-bold tabular-nums">
              {(s.totalScore ?? 0).toLocaleString("ko-KR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              <span className="ml-1 text-base font-semibold">점</span>
            </p>
            <p className="text-xs text-white/75">트로피 {earned}/{s.trophies.length}개 · 🔥 {s.streak}일 연속</p>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Kpi icon="🧩" label="푼 퍼즐" value={`${s.solved}개`} sub={`시작 ${s.played}판`} />
          <Kpi icon="⭐" label="최고 점수" value={s.best !== null ? fmtScore(s.best) : "—"} sub={s.average !== null ? `평균 ${fmtScore(s.average)}` : undefined} />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Kpi icon="⚡" label="최단 시간" value={s.fastestMs !== null ? fmtDuration(s.fastestMs) : "—"} />
        <Kpi icon="⏱️" label="총 플레이 시간" value={fmtDuration(s.totalMs)} />
        <Kpi icon="🎯" label="한 번에 정답" value={`${s.oneShots}번`} />
        <Kpi icon="📅" label="푼 날" value={`${s.activeDays}일`} sub={`연속 ${s.streak}일`} />
      </div>
    </>
  );
}

/** 그래프 묶음: 점수 추이 + 최근 14일 + 푼 비율 */
export function ProfileCharts({ s }: { s: ProfileStats }) {
  const solveRate = s.played ? s.solved / s.played : 0;
  return (
    <div className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
      <section className={card}>
        <h2 className="mb-1 text-base font-bold text-ink-800 dark:text-ink-100">점수 추이</h2>
        <p className="mb-3 text-xs text-ink-400">최근 푼 {s.scoreTrend.length}판</p>
        {s.scoreTrend.length >= 2 ? (
          <LineChart
            data={s.scoreTrend.map((p, i) => ({
              label: `${i + 1}`,
              value: p.score,
              hint: `${new Date(p.at).toLocaleDateString("ko-KR", { month: "numeric", day: "numeric" })} · ${p.digits}자리`,
            }))}
            unit="점"
          />
        ) : (
          <p className="py-8 text-center text-sm text-ink-400">두 판 이상 풀면 점수 추이가 보여요.</p>
        )}
      </section>
      <section className={`${card} flex flex-col gap-4`}>
        <div className="flex items-center gap-4">
          <Ring value={solveRate} label="푼 비율" />
          <p className="text-sm leading-relaxed text-ink-500">
            시작한 {s.played}판 중
            <br />
            <b className="text-ink-800 dark:text-ink-100">{s.solved}판</b>을 끝까지 풀었어요.
          </p>
        </div>
        <div>
          <h3 className="mb-1 text-xs font-bold text-ink-500">최근 14일</h3>
          <ColumnChart
            data={s.daily.map((d) => ({ label: shortDay(d.day), hint: d.day, value: d.won, total: d.total }))}
            width={320}
            height={150}
            unit="판"
            valueLabel="푼 판"
            totalLabel="시작"
          />
        </div>
      </section>
    </div>
  );
}

/** 트로피 진열장 */
export function TrophyCase({ s }: { s: ProfileStats }) {
  return (
    <section className={card}>
      <div className="mb-3 flex items-baseline justify-between">
        <h2 className="text-base font-bold text-ink-800 dark:text-ink-100">트로피</h2>
        <span className="text-xs text-ink-400">
          {s.trophies.filter((t) => t.earned).length}/{s.trophies.length}개 모음
        </span>
      </div>
      <ul className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
        {s.trophies.map((t) => (
          <li
            key={t.id}
            title={t.desc}
            className={`flex items-center gap-3 rounded-2xl px-3 py-2.5 ring-1 ${
              t.earned ? "bg-mustard-50 ring-mustard-200 dark:bg-mustard-950/30 dark:ring-mustard-800" : "ring-ink-200 dark:ring-ink-700"
            }`}
          >
            <span aria-hidden className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-2xl ${t.earned ? "bg-mustard-100 dark:bg-mustard-900/50" : "bg-ink-100 grayscale opacity-40 dark:bg-ink-800"}`}>
              {t.icon}
            </span>
            <span className="min-w-0 flex-1">
              <span className={`block truncate text-sm font-bold ${t.earned ? "text-ink-900 dark:text-ink-50" : "text-ink-400"}`}>
                {t.name}
                {t.earned && <span className="sr-only"> (받음)</span>}
              </span>
              {t.earned || !t.progress ? (
                <span className="block truncate text-[11px] text-ink-500">{t.desc}</span>
              ) : (
                <span className="mt-1 flex items-center gap-1.5">
                  <span className="h-1.5 flex-1 overflow-hidden rounded-full" style={{ background: "var(--chart-muted)" }}>
                    <span className="block h-full rounded-full" style={{ width: `${t.progress.value * 100}%`, background: "var(--chart-1)" }} />
                  </span>
                  <span className="shrink-0 text-[10px] tabular-nums text-ink-400">{t.progress.text}</span>
                </span>
              )}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
