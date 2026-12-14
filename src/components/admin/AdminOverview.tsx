"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { fetchAdminStats, type AdminStats } from "@/lib/api";
import { AdminSkeleton } from "../feedback/skeletons";
import { ErrorPanel } from "../feedback/ErrorPanel";

function Stat({ label, value, href, accent }: { label: string; value: number; href?: string; accent?: boolean }) {
  const inner = (
    <>
      <span className="text-xs font-semibold text-ink-500 dark:text-ink-400">{label}</span>
      <span className={`text-2xl font-bold tabular-nums ${accent ? "text-clay-600 dark:text-clay-400" : "text-ink-800 dark:text-ink-100"}`}>{value.toLocaleString()}</span>
    </>
  );
  const cls = "flex flex-col gap-1 rounded-2xl border border-ink-200 bg-paper px-4 py-3 shadow-sm dark:border-ink-800 dark:bg-ink-900";
  return href ? (
    <Link href={href} className={`${cls} transition hover:-translate-y-0.5 hover:shadow-md`}>
      {inner}
    </Link>
  ) : (
    <div className={cls}>{inner}</div>
  );
}

export function AdminOverview() {
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    let alive = true;
    fetchAdminStats()
      .then((s) => alive && setStats(s))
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
  if (!stats) return <AdminSkeleton />;

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
      <Stat label="플레이어" value={stats.playersTotal} />
      <Stat label="오늘 시작한 판" value={stats.gamesToday} />
      <Stat label="푼 판 (전체)" value={stats.wonTotal} href="/admin/leaderboard" />
      <Stat label="숨긴 기록" value={stats.hiddenTotal} href="/admin/leaderboard?hidden=only" />
      <Stat label="답변 대기 문의" value={stats.openInquiries} href="/admin/inquiries" accent={stats.openInquiries > 0} />
    </div>
  );
}
