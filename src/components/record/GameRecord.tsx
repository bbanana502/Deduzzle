import Link from "next/link";
import type { GameRecordView } from "@/lib/server/gameRecord";
import { HINT_LEVEL_LABEL } from "@/lib/entry";
import { fmtDuration } from "@/lib/account";
import { fmtScore } from "@/lib/puzzle/score";
import { FeedbackRow, FeedbackLegend } from "../play/FeedbackRow";
import { CopyLinkButton } from "./CopyLinkButton";

const card = "rounded-3xl border border-ink-200 bg-paper p-5 shadow-sm sm:p-6 dark:border-ink-800 dark:bg-ink-900";
const STATUS: Record<GameRecordView["status"], string> = { won: "다 풂", playing: "푸는 중", abandoned: "그만둔 판" };

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-1 rounded-2xl bg-ink-50 px-4 py-3 dark:bg-ink-800/60">
      <span className="text-xs font-semibold text-ink-500 dark:text-ink-400">{label}</span>
      <span className="text-lg font-bold tabular-nums text-ink-800 dark:text-ink-100">{value}</span>
    </div>
  );
}

/** 게임 기록 한 판 보기 (서버 컴포넌트) */
export function GameRecord({ record: r }: { record: GameRecordView }) {
  const won = r.status === "won";
  const time = r.finishedAt ? new Date(r.finishedAt).getTime() - new Date(r.createdAt).getTime() : null;
  const started = new Date(r.createdAt).toLocaleString("ko-KR", { year: "numeric", month: "long", day: "numeric", hour: "2-digit", minute: "2-digit" });

  return (
    <div className="flex flex-col gap-5">
      <section className={`${card} flex flex-col gap-5`}>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-semibold text-ink-400">게임 기록 · {started}</p>
            <h1 className="mt-1 truncate text-2xl font-bold text-ink-900 dark:text-ink-50">
              {r.username ? (
                <Link href={`/u/${encodeURIComponent(r.username)}`} className="hover:underline">
                  {r.nickname}
                </Link>
              ) : (
                r.nickname
              )}
              <span className="ml-2 text-base font-semibold text-ink-500">
                {r.digitCount}자리 · {HINT_LEVEL_LABEL[r.hintLevel]}
              </span>
            </h1>
            <div className="mt-2 flex flex-wrap gap-1.5 text-xs font-bold">
              <span className={`rounded-full px-2.5 py-0.5 ${won ? "bg-sage-100 text-sage-700 dark:bg-sage-900 dark:text-sage-200" : "bg-mustard-100 text-mustard-800"}`}>
                {STATUS[r.status]}
              </span>
              {r.hidden && <span className="rounded-full bg-ink-200 px-2.5 py-0.5 text-ink-600">리더보드에서 숨김</span>}
              {r.mine && <span className="rounded-full bg-mustard-200 px-2.5 py-0.5 text-mustard-800">내 기록</span>}
            </div>
          </div>
          <CopyLinkButton />
        </div>

        {r.answer && (
          <div className="flex items-center gap-3">
            <span className="text-xs font-semibold text-ink-500">정답</span>
            <div className="flex gap-1.5">
              {r.answer.map((d, i) => (
                <span key={i} className="flex h-11 w-10 items-center justify-center rounded-xl bg-sage-600 font-mono text-xl font-bold text-white">
                  {d}
                </span>
              ))}
            </div>
          </div>
        )}

        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          <Stat label="점수" value={r.score !== null ? `${fmtScore(r.score)}점` : "—"} />
          <Stat label="걸린 시간" value={time !== null ? fmtDuration(time) : "—"} />
          <Stat label="시도" value={`${r.attempts.length}회`} />
          <Stat label="추가 힌트 · 원인 보기" value={`${r.extraHints} · ${r.causeReveals}`} />
        </div>
      </section>

      <section className={card}>
        <h2 className="mb-3 text-base font-bold text-ink-800 dark:text-ink-100">받은 힌트</h2>
        <ol className="flex flex-col gap-1.5 text-[15px] text-ink-700 dark:text-ink-200">
          {r.hints.map((h, i) => (
            <li key={i} className="flex gap-2">
              <span className="w-6 shrink-0 text-right font-mono text-sm text-ink-400">{i + 1}.</span>
              <span>
                {h}
                {i >= r.baseHintCount && <span className="ml-1.5 rounded bg-clay-100 px-1.5 py-0.5 text-[11px] font-bold text-clay-700">추가</span>}
              </span>
            </li>
          ))}
        </ol>
      </section>

      <section className={card}>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-bold text-ink-800 dark:text-ink-100">시도 기록</h2>
          {r.answer && r.attempts.length > 0 && <FeedbackLegend />}
        </div>
        {r.attempts.length === 0 ? (
          <p className="text-sm text-ink-400">아직 제출한 답이 없어요.</p>
        ) : (
          <ol className="flex flex-col gap-2">
            {r.attempts.map((a, i) => (
              <li key={i} className="flex flex-col gap-1">
                <div className="flex items-center gap-3">
                  <span className="w-5 text-right text-xs text-ink-400">{i + 1}</span>
                  <FeedbackRow guess={a.guess} feedback={a.feedback} />
                  {a.isCorrect && <span className="text-xs font-bold text-sage-700">정답</span>}
                  <span className="ml-auto text-xs text-ink-400">
                    {new Date(a.createdAt).toLocaleTimeString("ko-KR", { hour: "2-digit", minute: "2-digit", second: "2-digit" })}
                  </span>
                </div>
                {a.cause && <p className="ml-8 rounded-xl bg-clay-50 px-3 py-1.5 text-xs text-clay-700 dark:bg-clay-950/40 dark:text-clay-200">원인: {a.cause}</p>}
              </li>
            ))}
          </ol>
        )}
      </section>
    </div>
  );
}
