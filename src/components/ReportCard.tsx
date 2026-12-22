"use client";

import { useEffect, useRef, useState } from "react";
import { useGameStore } from "@/store/gameStore";
import { fetchReport } from "@/lib/api";
import { HINT_LEVEL_LABEL } from "@/lib/entry";
import { drawReportCard, REPORT_SIZE, type ReportData } from "@/lib/reportCard";
import { useAuthUser } from "@/lib/supabase/auth";
import { LoginNotice, useLoginFlow } from "./auth/useLoginFlow";
import { GoogleMark } from "./auth/GoogleMark";

/** 정답 화면의 성적표: 미리보기 이미지 + 저장/공유. 로그인 여부에 따라 내용이 달라진다. */
export function ReportCard() {
  const s = useGameStore();
  const user = useAuthUser();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [url, setUrl] = useState<string | null>(null);
  const [account, setAccount] = useState<"google" | "guest" | null>(null);
  const { busy, notice, clearNotice, login } = useLoginFlow();

  const answer = s.review?.find((r) => r.isCorrect)?.guess ?? [];
  const fileName = `deduzzle-성적표-${s.finishedAt ? new Date(s.finishedAt).toISOString().slice(0, 10) : "today"}.png`;

  useEffect(() => {
    if (!s.gameId || s.score === null || user === undefined) return;
    let alive = true;
    (async () => {
      const report = await fetchReport(s.gameId!).catch(() => null);
      const acc = report?.account ?? (user && !user.isAnonymous ? "google" : "guest");
      const data: ReportData = {
        nickname: s.nickname || user?.name || "플레이어",
        digitCount: s.digitCount,
        levelLabel: HINT_LEVEL_LABEL[s.hintLevel] ?? "힌트",
        answer,
        hideAnswer: !!(s.dailyDay || s.challengeOf || s.customId),
        score: s.score!,
        attempts: s.review?.length ?? 0,
        extraHints: Math.max(0, s.hints.length - s.baseHintCount),
        elapsedMs: (s.finishedAt || Date.now()) - s.startedAt,
        date: new Date(s.finishedAt || Date.now()),
        account: acc,
        rank: report?.rank,
        stats: report?.account === "google" ? report.stats : undefined,
        verifyCode: report?.account === "google" ? report.verifyCode : undefined,
      };
      const canvas = canvasRef.current;
      if (!canvas || !alive) return;
      await drawReportCard(canvas, data);
      if (!alive) return;
      setAccount(acc);
      setUrl(canvas.toDataURL("image/png"));
    })();
    return () => {
      alive = false;
    };
    // 같은 판에서는 한 번만 그린다
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [s.gameId, s.score, user === undefined]);

  const share = async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/png"));
    if (!blob) return;
    const file = new File([blob], fileName, { type: "image/png" });
    if (navigator.canShare?.({ files: [file] })) {
      await navigator.share({ files: [file], title: "Deduzzle 성적표" }).catch(() => {});
    }
  };
  const canShare = typeof navigator !== "undefined" && "canShare" in navigator;

  return (
    <section className="flex flex-col gap-4">
      <canvas ref={canvasRef} className="hidden" width={REPORT_SIZE.width} height={REPORT_SIZE.height} />
      <div className="overflow-hidden rounded-3xl shadow-lg ring-1 ring-ink-200 dark:ring-ink-800" style={{ aspectRatio: "1080 / 1350" }}>
        {url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={url} alt="이번 판 성적표" className="rise h-full w-full" />
        ) : (
          <div className="h-full w-full animate-pulse bg-ink-100 dark:bg-ink-800" />
        )}
      </div>

      <div className="grid grid-cols-[1fr_auto] gap-2">
        <a
          href={url ?? undefined}
          download={fileName}
          aria-disabled={!url}
          className={`flex h-14 items-center justify-center gap-2 rounded-2xl bg-sage-600 text-lg font-bold text-white shadow-sm transition hover:bg-sage-500 active:scale-[0.99] ${url ? "" : "pointer-events-none opacity-50"}`}
        >
          <svg viewBox="0 0 24 24" className="h-5 w-5 fill-none stroke-current stroke-2 [stroke-linecap:round] [stroke-linejoin:round]">
            <path d="M12 4v11M7 10l5 5 5-5M5 20h14" />
          </svg>
          성적표 저장
        </a>
        {canShare && (
          <button
            type="button"
            onClick={share}
            disabled={!url}
            className="h-14 rounded-2xl bg-paper px-5 font-bold text-ink-700 ring-1 ring-ink-200 transition hover:bg-ink-50 disabled:opacity-50 dark:bg-ink-900 dark:text-ink-200 dark:ring-ink-700"
          >
            공유
          </button>
        )}
      </div>

      {account === "guest" && (
        <div className="flex flex-col items-center gap-3 rounded-2xl bg-mustard-50 p-4 text-center dark:bg-mustard-950/50">
          <p className="text-sm leading-relaxed text-mustard-800 dark:text-mustard-200">
            Google로 로그인하면 이 기록이 내 계정에 남아요.
          </p>
          <button
            type="button"
            // 결과 화면은 로그인 이동 중에 사라지므로, 로그인 후 이번 기록이 남은 내 프로필로 보낸다
            onClick={() => login(false, false, "/me")}
            disabled={busy}
            className="inline-flex h-11 items-center gap-2 rounded-full bg-paper px-5 text-sm font-bold text-ink-800 shadow-sm ring-1 ring-ink-200 transition hover:-translate-y-0.5 hover:shadow-md disabled:opacity-60 dark:bg-ink-900 dark:text-ink-100 dark:ring-ink-700"
          >
            <GoogleMark />
            {busy ? "이동 중..." : "Google로 로그인"}
          </button>
          <LoginNotice notice={notice} onClose={clearNotice} onUseExisting={() => login(true)} align="center" />
        </div>
      )}
    </section>
  );
}
