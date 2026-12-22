"use client";

import { Icon } from "@/components/icons/Icon";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

const WARN_MS = 5 * 60_000;

function mmss(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

/** 관리자 로그인 남은 시간 + [연장]. 끝나면 로그인 화면으로 보낸다 */
export function SessionTimer() {
  const router = useRouter();
  const [expiresAt, setExpiresAt] = useState<number | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    fetch("/api/admin/session", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((b) => b?.expiresAt && setExpiresAt(b.expiresAt))
      .catch(() => {});
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const left = expiresAt === null ? null : expiresAt - now;
  useEffect(() => {
    if (left !== null && left <= 0) router.replace("/admin/login");
  }, [left, router]);

  if (left === null) return null;
  const warn = left <= WARN_MS;

  const extend = async () => {
    setBusy(true);
    const r = await fetch("/api/admin/session", { method: "POST" }).catch(() => null);
    const b = r?.ok ? await r.json().catch(() => null) : null;
    if (b?.expiresAt) setExpiresAt(b.expiresAt);
    else router.replace("/admin/login");
    setBusy(false);
  };

  return (
    <span
      className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-semibold ring-1 ${
        warn ? "bg-clay-50 text-clay-700 ring-clay-200 dark:bg-clay-950/40 dark:text-clay-300 dark:ring-clay-800" : "text-ink-500 ring-ink-200 dark:ring-ink-700"
      }`}
      title="관리자 로그인은 최대 1시간 · 관리자 화면을 떠나면 바로 로그아웃돼요"
    >
      <Icon name="hourglass" className="h-3.5 w-3.5" />
      <span className="tabular-nums" aria-label={`자동 로그아웃까지 ${mmss(left)}`}>
        {mmss(left)}
      </span>
      <button type="button" onClick={extend} disabled={busy} className="rounded-full bg-ink-100 px-2 py-0.5 text-ink-700 hover:bg-ink-200 disabled:opacity-50 dark:bg-ink-800 dark:text-ink-200">
        {busy ? "…" : "연장"}
      </button>
    </span>
  );
}
