"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { fetchAdminDashboard, type AdminDashboard } from "@/lib/api";
import { HINT_LEVEL_LABEL } from "@/lib/entry";
import { INQUIRY_CATEGORY_LABEL, INQUIRY_STATUS_LABEL, inquiryTitle, type InquiryCategory } from "@/lib/inquiry";
import { fmtScore } from "@/lib/puzzle/score";
import { shortDay } from "@/lib/dashboard";
import { ColumnChart, Ring } from "../charts/Charts";
import { Icon, type IconName } from "../icons/Icon";
import { AdminSkeleton } from "../feedback/skeletons";
import { ErrorPanel } from "../feedback/ErrorPanel";

const card = "rounded-3xl border border-ink-200 bg-paper p-5 shadow-sm dark:border-ink-800 dark:bg-ink-900";

function Kpi({ icon, label, value, desc, sub, href, alert }: { icon: IconName; label: string; value: string; desc: string; sub?: string; href?: string; alert?: boolean }) {
  const inner = (
    <>
      <span className="flex items-start justify-between gap-2">
        <span className="text-sm font-bold text-ink-700 dark:text-ink-200">{label}</span>
        <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${alert ? "bg-clay-100 text-clay-600 dark:bg-clay-950 dark:text-clay-300" : "bg-sage-50 text-sage-700 dark:bg-sage-950/50 dark:text-sage-300"}`}>
          <Icon name={icon} className="h-[18px] w-[18px]" />
        </span>
      </span>
      <span className={`text-3xl font-bold tabular-nums tracking-tight ${alert ? "text-clay-600 dark:text-clay-400" : "text-ink-900 dark:text-ink-50"}`}>{value}</span>
      <span className="text-xs leading-snug text-ink-400">{desc}</span>
      {sub && <span className="mt-auto border-t border-ink-100 pt-2 text-xs font-medium text-ink-500 dark:border-ink-800 dark:text-ink-400">{sub}</span>}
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

/** 카드 제목 + 무엇을 보여주는지 한 줄 설명 */
function Title({ title, desc, right }: { title: string; desc: string; right?: React.ReactNode }) {
  return (
    <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
      <div>
        <h2 className="text-base font-bold text-ink-800 dark:text-ink-100">{title}</h2>
        <p className="mt-0.5 text-xs text-ink-400">{desc}</p>
      </div>
      {right}
    </div>
  );
}

/** 관리자 대시보드: 숫자 카드 · 최근 14일 그래프 · 푼 비율 · 자릿수/힌트 양 분포 · 최근 문의 */
export function AdminOverview() {
  const [d, setD] = useState<AdminDashboard | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [tick, setTick] = useState(0);
  const [loadedAt, setLoadedAt] = useState(() => Date.now());

  useEffect(() => {
    let alive = true;
    fetchAdminDashboard()
      .then((r) => {
        if (!alive) return;
        setD(r);
        setLoadedAt(Date.now());
      })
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
  const updatedAt = new Date(loadedAt).toLocaleTimeString("ko-KR", { hour: "2-digit", minute: "2-digit" });

  return (
    <div className="flex flex-col gap-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-ink-900 dark:text-ink-50">대시보드</h1>
          <p className="mt-1 text-sm text-ink-500">Deduzzle 전체 이용 현황이에요. 날짜는 한국 시간 기준이고, 숨긴 기록은 점수·분포에서 빠져요.</p>
        </div>
        <button
          type="button"
          onClick={() => setTick((t) => t + 1)}
          className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold text-ink-500 ring-1 ring-ink-200 hover:bg-ink-50 dark:ring-ink-700 dark:hover:bg-ink-800"
        >
          <Icon name="clock" className="h-3.5 w-3.5" />
          {updatedAt} 기준 · 새로고침
        </button>
      </header>

      {/* 숫자 카드: 오늘 → 누적 → 할 일 */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi icon="game" label="오늘 플레이" value={`${k.gamesToday.toLocaleString()}판`} desc="오늘 0시부터 시작된 게임 수" sub={`끝까지 푼 판 ${k.wonToday} · 플레이한 사람 ${k.activeToday}명`} />
        <Kpi icon="users" label="가입 계정" value={`${k.players.toLocaleString()}명`} desc="Google로 로그인해 계정 이름까지 만든 사람 (게스트 제외)" sub={`지금까지 시작된 게임 ${k.games.toLocaleString()}판`} href="/admin/accounts" />
        <Kpi
          icon="trophy"
          label="끝까지 푼 판"
          value={`${k.won.toLocaleString()}판`}
          desc="정답까지 맞힌 게임 수 (누적)"
          sub={k.averageScore !== null ? `평균 점수 ${fmtScore(k.averageScore)}점` : "아직 푼 판이 없어요"}
          href="/admin/leaderboard"
        />
        <Kpi
          icon="chat"
          label="답변 대기 문의"
          value={`${k.openInquiries.toLocaleString()}건`}
          desc="아직 답변하지 않은 문의 · 누르면 문의 관리"
          sub={k.hidden ? `리더보드에서 숨긴 기록 ${k.hidden}개` : "리더보드에서 숨긴 기록 없음"}
          href="/admin/inquiries"
          alert={k.openInquiries > 0}
        />
      </div>

      {/* 최근 14일 */}
      <section className={card}>
        <Title
          title="최근 14일 게임 수"
          desc={`날마다 시작된 게임(회색)과 그중 끝까지 푼 게임(초록). 14일 동안 ${sum14}판 · 막대에 마우스를 올리면 숫자가 보여요`}
          right={
          <span className="flex items-center gap-3 text-xs text-ink-500">
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm" style={{ background: "var(--chart-muted)" }} /> 시작한 판
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm" style={{ background: "var(--chart-1)" }} /> 푼 판
            </span>
          </span>
          }
        />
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
          <Title title="끝까지 푼 비율" desc="시작한 게임 중 정답까지 간 게임의 비율 (누적)" />
          <div className="flex items-center gap-5">
            <Ring value={solveRate} label="푼 비율" size={108} />
            <p className="text-sm leading-relaxed text-ink-500">
              시작한 {k.games.toLocaleString()}판 중<br />
              <b className="text-ink-800 dark:text-ink-100">{k.won.toLocaleString()}판</b>을 끝까지 풀었어요.
            </p>
          </div>
          <div className="flex flex-col gap-2">
            <h3 className="text-xs font-bold text-ink-500">푼 판의 힌트 양 · 어떤 난이도를 많이 푸나요</h3>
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
          <Title title="자릿수별 푼 판" desc="몇 자리 퍼즐이 많이 풀렸는지 (누적, 숨긴 기록 제외)" />
          {d.byDigits.length ? (
            <ColumnChart data={d.byDigits.map((x) => ({ label: `${x.digits}자리`, value: x.count }))} height={200} unit="판" valueLabel="푼 판" />
          ) : (
            <p className="text-sm text-ink-400">아직 푼 판이 없어요.</p>
          )}
        </section>
      </div>

      {/* 최근 문의 */}
      <section className={card}>
        <Title
          title="최근 문의"
          desc="가장 최근에 들어온 문의 5개"
          right={
            <Link href="/admin/inquiries" className="inline-flex items-center gap-1 text-xs font-semibold text-sage-700 hover:underline dark:text-sage-300">
              문의 관리 <Icon name="arrowRight" className="h-3.5 w-3.5" />
            </Link>
          }
        />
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
