"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { fetchDaily, type DailyInfo } from "@/lib/api";
import { fmtScore } from "@/lib/puzzle/score";
import { Icon } from "../icons/Icon";

/** 처음 화면의 "오늘의 퍼즐" 카드: 누르면 /daily */
export function DailyCard() {
  const [d, setD] = useState<DailyInfo | null>(null);
  useEffect(() => {
    let alive = true;
    fetchDaily()
      .then((r) => alive && setD(r))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);
  if (d && !d.ready) return null;
  const done = d?.ready && d.me?.status === "won";

  return (
    <Link
      href="/daily"
      className="group flex items-center gap-3 rounded-2xl bg-gradient-to-br from-sage-600 to-sage-800 px-4 py-3.5 text-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
    >
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/15 ring-1 ring-white/25">
        <Icon name="calendar" className="h-5 w-5" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-base font-bold">오늘의 퍼즐{d?.ready ? ` #${d.number}` : ""}</span>
        <span className="block truncate text-xs text-white/80">
          {!d
            ? "모두가 같은 문제를 풀어요"
            : done
              ? `오늘 풀었어요 · ${fmtScore(d.me!.score)}점 · ${d.me!.rank}위`
              : `모두가 같은 문제 · 오늘 ${d.ready ? d.players : 0}명 도전`}
        </span>
      </span>
      <Icon name="arrowRight" className="h-5 w-5 shrink-0 transition group-hover:translate-x-0.5" />
    </Link>
  );
}
