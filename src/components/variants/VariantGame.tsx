"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { fetchActiveVariant, fetchVariant, fetchVariantBoard, giveUpVariant, guessVariant, startVariant, type VariantGame as Game, type VariantRankRow } from "@/lib/api";
import { ensureSession } from "@/lib/supabase/ensureSession";
import { useAuthUser } from "@/lib/supabase/auth";
import { useAccount } from "@/lib/useAccount";
import { KIND_META, LEVEL_BASE, LEVEL_NAME } from "@/lib/variants/meta";
import { VARIANT_LEVELS, type VariantKind, type VariantLevel } from "@/lib/variants/common";
import { fmtDuration } from "@/lib/account";
import { fmtScore } from "@/lib/puzzle/score";
import { useSubmitLock } from "@/lib/hooks/useSubmitLock";
import { MEDAL } from "../LeaderboardView";
import { Icon } from "../icons/Icon";
import { Skeleton } from "../feedback/Skeleton";
import { VariantGuide, guideSeen } from "./VariantGuide";
import { HintChecklist } from "./HintChecklist";
import { KindPicker } from "./KindPicker";
import { ArithBoard, ColorsBoard, LogicBoard, Marble, WordBoard, colorText } from "./boards";

const card = "rounded-3xl border border-ink-200 bg-paper p-5 shadow-sm sm:p-6 dark:border-ink-800 dark:bg-ink-900";
const NICK_KEY = "deduzzle:nickname";
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Value = any;

function emptyValue(g: Game): Value {
  const p = g.puzzle;
  switch (g.kind) {
    case "colors":
      return Array(p.slots).fill(null);
    case "arith":
      return Array(p.letters.length).fill(null);
    case "logic":
      return p.categories.map(() => Array(p.theme.labels.length).fill(-1));
    case "word":
      return "";
  }
}
const draftKey = (id: string) => `deduzzle:vdraft:${id}`;

function useElapsed(startedAt: string | null, stopped: boolean) {
  const [now, setNow] = useState(0);
  useEffect(() => {
    if (!startedAt || stopped) return;
    const tick = () => setNow(Date.now());
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [startedAt, stopped]);
  return startedAt && now ? Math.max(0, now - Date.parse(startedAt)) : 0;
}

/** 정답 보여주기 (종류마다) */
function AnswerView({ g, answer }: { g: Game; answer: unknown }) {
  const p = g.puzzle;
  if (g.kind === "colors")
    return (
      <div className="flex flex-wrap justify-center gap-2">
        {(answer as number[]).map((c, i) => (
          <span key={i} className="flex flex-col items-center gap-1">
            <Marble hex={p.palette[c].hex} />
            <span className="text-xs text-ink-500">{p.palette[c].name}</span>
          </span>
        ))}
      </div>
    );
  if (g.kind === "arith")
    return (
      <div className="flex flex-wrap justify-center gap-3 font-mono text-xl font-bold">
        {(answer as number[]).map((v, i) => (
          <span key={i} className="rounded-xl bg-ink-50 px-3 py-2 dark:bg-ink-800">
            <span className="text-clay-600 dark:text-clay-300">{p.letters[i]}</span> = {v}
          </span>
        ))}
      </div>
    );
  if (g.kind === "logic") return <LogicBoard puzzle={p} value={answer as number[][]} onChange={() => {}} disabled />;
  return <p className="text-center text-4xl font-bold tracking-widest text-ink-900 dark:text-ink-50">{answer as string}</p>;
}

function Ranking({ kind, level, tick }: { kind: VariantKind; level: VariantLevel; tick: number }) {
  const [data, setData] = useState<{ top: VariantRankRow[]; me: VariantRankRow | null; players: number } | null>(null);
  useEffect(() => {
    let alive = true;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setData(null);
    fetchVariantBoard(kind, level)
      .then((r) => alive && setData(r))
      .catch(() => alive && setData({ top: [], me: null, players: 0 }));
    return () => {
      alive = false;
    };
  }, [kind, level, tick]);
  return (
    <section className={`${card} fade-up`} style={{ "--d": "120ms" } as React.CSSProperties}>
      <h2 className="text-base font-bold text-ink-800 dark:text-ink-100">
        {LEVEL_NAME[level]} 순위 <span className="text-xs font-medium text-ink-400">{data ? `${data.players}명` : ""}</span>
      </h2>
      <p className="mb-3 text-xs text-ink-400">사람마다 가장 좋은 기록 · 점수 높은 순, 같으면 빠른 순</p>
      {!data ? (
        <Skeleton className="h-24" />
      ) : data.top.length === 0 ? (
        <p className="py-5 text-center text-sm text-ink-400">아직 기록이 없어요. 첫 번째가 되어 보세요!</p>
      ) : (
        <ol className="flex flex-col">
          {[...data.top, ...(data.me && !data.top.some((t) => t.isMe) ? [data.me] : [])].map((r) => (
            <li key={`${r.rank}-${r.nickname}`} className={`flex items-center gap-3 border-t border-ink-100 py-2.5 first:border-t-0 dark:border-ink-800 ${r.isMe ? "-mx-3 rounded-xl bg-mustard-50/80 px-3 dark:bg-mustard-950/30" : ""}`}>
              <span className={`w-7 text-center font-bold ${r.rank <= 3 ? MEDAL[r.rank - 1] : "text-ink-400"}`}>{r.rank}</span>
              <span className="min-w-0 flex-1 truncate font-semibold text-ink-800 dark:text-ink-100">{r.nickname}</span>
              <span className="text-xs tabular-nums text-ink-400">
                {fmtDuration(r.timeMs)} · {r.attempts}회
              </span>
              <span className="w-20 text-right font-bold tabular-nums text-sage-700 dark:text-sage-300">{fmtScore(r.score)}</span>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

/** 새 퍼즐 종류 한 판: 난이도 고르기 → 풀기 → 결과 (+ 처음 하는 사람용 안내, 이어 하기, 순위) */
export function VariantGame({ kind }: { kind: VariantKind }) {
  const meta = KIND_META[kind];
  const user = useAuthUser();
  const { me } = useAccount(user);
  const [level, setLevel] = useState<VariantLevel>("easy");
  const [nick, setNick] = useState("");
  const [game, setGame] = useState<Game | null>(null);
  const [resume, setResume] = useState<Game | null>(null);
  const [value, setValue] = useState<Value>(null);
  const [msg, setMsg] = useState<{ tone: "bad" | "info"; text: string } | null>(null);
  const [result, setResult] = useState<{ score?: number; timeMs?: number; answer: unknown; gaveUp?: boolean } | null>(null);
  const [guide, setGuide] = useState(false);
  const [confirmGiveUp, setConfirmGiveUp] = useState(false);
  const [shake, setShake] = useState(0);
  const [rankTick, setRankTick] = useState(0);
  const lock = useSubmitLock();

  const open = useCallback((g: Game) => {
    setGame(g);
    setMsg(null);
    setConfirmGiveUp(false);
    if (g.status !== "playing") {
      setResult({ score: g.score ?? undefined, answer: g.answer, gaveUp: g.status === "abandoned", timeMs: g.finishedAt ? Date.parse(g.finishedAt) - Date.parse(g.startedAt) : undefined });
      return;
    }
    setResult(null);
    let v: Value = emptyValue(g);
    try {
      const saved = localStorage.getItem(draftKey(g.id));
      if (saved) v = JSON.parse(saved);
    } catch {}
    setValue(v);
  }, []);

  useEffect(() => {
    try {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setNick(localStorage.getItem(NICK_KEY) ?? "");
    } catch {}
    if (!guideSeen(kind)) setGuide(true);
    const id = new URLSearchParams(window.location.search).get("game");
    if (id) fetchVariant(id).then(open).catch(() => {});
    else fetchActiveVariant(kind).then(setResume).catch(() => {});
  }, [kind, open]);

  useEffect(() => {
    if (!game || game.status !== "playing" || value === null) return;
    try {
      localStorage.setItem(draftKey(game.id), JSON.stringify(value));
    } catch {}
  }, [game, value]);

  const elapsed = useElapsed(game?.status === "playing" ? game.startedAt : null, !!result);
  const username = me?.username ?? null;

  const start = (lv: VariantLevel) =>
    lock.run(async () => {
      setMsg(null);
      try {
        await ensureSession();
        if (!username && nick.trim()) localStorage.setItem(NICK_KEY, nick.trim());
        const g = await startVariant({ kind, level: lv, nickname: username ?? (nick.trim() || undefined) });
        setResume(null);
        open(g);
        window.history.replaceState(null, "", `/play/${kind}?game=${g.id}`);
        window.scrollTo({ top: 0, behavior: "smooth" });
      } catch (e) {
        setMsg({ tone: "bad", text: e instanceof Error ? e.message : "시작하지 못했어요." });
      }
    });

  const submit = () =>
    lock.run(async () => {
      if (!game) return;
      setMsg(null);
      try {
        const r = await guessVariant(game.id, value);
        if (r.retry) return setMsg({ tone: "info", text: r.retry });
        if (r.correct) {
          try {
            localStorage.removeItem(draftKey(game.id));
          } catch {}
          setGame({ ...game, status: "won", wrongCount: r.wrongCount, score: r.score ?? null });
          setResult({ score: r.score, timeMs: r.timeMs, answer: r.answer });
          setRankTick((t) => t + 1);
          window.scrollTo({ top: 0, behavior: "smooth" });
          return;
        }
        setGame({ ...game, wrongCount: r.wrongCount });
        setShake((x) => x + 1);
        setMsg({ tone: "bad", text: "아쉽지만 정답이 아니에요. 힌트를 다시 살펴보세요." });
      } catch (e) {
        setMsg({ tone: "bad", text: e instanceof Error ? e.message : "제출하지 못했어요." });
      }
    });

  const giveUp = () =>
    lock.run(async () => {
      if (!game) return;
      const r = await giveUpVariant(game.id).catch(() => null);
      if (!r) return;
      setGame({ ...game, status: "abandoned" });
      setResult({ answer: r.answer, gaveUp: true });
    });

  const header = (
    <div className="fade-up flex flex-wrap items-center gap-3">
      <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-sage-600 text-white shadow-sm">
        <Icon name={meta.icon} className="h-6 w-6" />
      </span>
      <div className="min-w-0 flex-1">
        <h1 className="text-2xl font-bold text-ink-900 sm:text-3xl dark:text-ink-50">{meta.title}</h1>
        <p className="text-sm text-ink-500">{meta.short}</p>
      </div>
      <button type="button" onClick={() => setGuide(true)} className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-sm font-semibold text-ink-600 ring-1 ring-ink-200 transition hover:bg-ink-50 dark:text-ink-300 dark:ring-ink-700 dark:hover:bg-ink-800">
        <Icon name="question" className="h-4 w-4" />
        어떻게 하나요?
      </button>
    </div>
  );

  // ── 결과 ──
  if (game && result) {
    return (
      <div className="flex flex-col gap-5">
        {header}
        <section className={`${card} pop flex flex-col items-center gap-4 text-center`}>
          {result.gaveUp ? (
            <>
              <p className="text-sm font-semibold text-ink-500">정답은 이거였어요</p>
              <AnswerView g={game} answer={result.answer} />
            </>
          ) : (
            <>
              <span className="flex h-14 w-14 items-center justify-center rounded-full bg-sage-100 text-sage-700 dark:bg-sage-900 dark:text-sage-200">
                <Icon name="trophy" className="h-7 w-7" />
              </span>
              <p className="text-sm font-semibold text-sage-700 dark:text-sage-300">정답! {LEVEL_NAME[game.level]}</p>
              <p className="text-5xl font-bold tabular-nums text-ink-900 dark:text-ink-50">{fmtScore(result.score)}</p>
              <p className="text-sm text-ink-500">
                {result.timeMs ? fmtDuration(result.timeMs) : ""} · 시도 {game.wrongCount + 1}회
              </p>
              <AnswerView g={game} answer={result.answer} />
            </>
          )}
          <div className="mt-2 flex flex-wrap justify-center gap-2">
            {game.customId ? (
              <Link href={`/p/${game.customId}`} className="rounded-full bg-sage-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-sage-500">
                이 문제 순위 보기
              </Link>
            ) : (
              <button type="button" disabled={lock.pending} onClick={() => start(game.level)} className="rounded-full bg-sage-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-sage-500 disabled:opacity-60">
                같은 난이도 한 판 더
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setGame(null);
                setResult(null);
                setLevel(game.level);
                window.history.replaceState(null, "", `/play/${kind}`);
              }}
              className="rounded-full px-5 py-2.5 text-sm font-semibold text-ink-600 ring-1 ring-ink-200 hover:bg-ink-50 dark:text-ink-300 dark:ring-ink-700 dark:hover:bg-ink-800"
            >
              난이도 고르기
            </button>
            <Link href="/play" className="rounded-full px-5 py-2.5 text-sm font-semibold text-ink-600 ring-1 ring-ink-200 hover:bg-ink-50 dark:text-ink-300 dark:ring-ink-700 dark:hover:bg-ink-800">
              다른 퍼즐
            </Link>
          </div>
        </section>
        {!game.customId && <Ranking kind={kind} level={game.level} tick={rankTick} />}
        <VariantGuide meta={meta} open={guide} onClose={() => setGuide(false)} />
      </div>
    );
  }

  // ── 푸는 중 ──
  if (game && value !== null) {
    const p = game.puzzle;
    const filled = game.kind === "word" ? (value as string).trim().length > 0 : game.kind === "logic" ? (value as number[][]).every((r) => r.every((x) => x >= 0)) : (value as (number | null)[]).every((x) => x !== null);
    return (
      <div className="flex flex-col gap-5">
        {header}
        <div className="fade-up flex flex-wrap items-center gap-2 text-sm" style={{ "--d": "40ms" } as React.CSSProperties}>
          <span className="rounded-full bg-ink-900 px-3 py-1 font-bold text-white dark:bg-ink-50 dark:text-ink-900">{LEVEL_NAME[game.level]}</span>
          <span className="rounded-full bg-ink-100 px-3 py-1 font-semibold tabular-nums text-ink-600 dark:bg-ink-800 dark:text-ink-300">
            <Icon name="clock" className="mr-1 inline h-3.5 w-3.5 align-[-2px]" />
            {fmtDuration(elapsed)}
          </span>
          <span className="rounded-full bg-ink-100 px-3 py-1 font-semibold text-ink-600 dark:bg-ink-800 dark:text-ink-300">틀린 횟수 {game.wrongCount}</span>
        </div>

        {(p.theme || p.topic !== undefined) && (
          <div className="fade-up rounded-2xl bg-sage-50 px-4 py-3 text-[15px] text-sage-900 dark:bg-sage-950/40 dark:text-sage-100" style={{ "--d": "60ms" } as React.CSSProperties}>
            {p.theme ? (
              <>
                <b>{p.theme.title}</b> · {p.theme.intro}
              </>
            ) : p.topic ? (
              <>
                주제: <b>{p.topic}</b> · 한글 {p.length}글자 낱말
              </>
            ) : (
              <>한글 {p.length}글자 낱말 (주제 비공개)</>
            )}
          </div>
        )}

        <section className={`${card} fade-up`} style={{ "--d": "80ms" } as React.CSSProperties}>
          <h2 className="mb-1 text-base font-bold text-ink-800 dark:text-ink-100">힌트 {p.hints.length}개</h2>
          <p className="mb-3 text-xs text-ink-400">힌트만으로 답이 하나로 정해져요. 다 쓴 힌트는 눌러서 지워 두세요.</p>
          <HintChecklist gameId={game.id} hints={p.hints} render={game.kind === "colors" ? (h) => colorText(h, p.palette) : undefined} />
        </section>

        <section key={shake} className={`${card} fade-up flex flex-col gap-5 ${shake ? "animate-[shake_0.4s]" : ""}`} style={{ "--d": "120ms" } as React.CSSProperties}>
          {game.kind === "colors" && <ColorsBoard puzzle={p} value={value} onChange={setValue} />}
          {game.kind === "arith" && <ArithBoard puzzle={p} value={value} onChange={setValue} />}
          {game.kind === "logic" && <LogicBoard puzzle={p} value={value} onChange={setValue} />}
          {game.kind === "word" && <WordBoard puzzle={p} value={value} onChange={setValue} onSubmit={submit} />}
          {msg && (
            <p role="status" className={`text-center text-sm font-semibold ${msg.tone === "bad" ? "text-clay-600" : "text-mustard-700 dark:text-mustard-300"}`}>
              {msg.text}
            </p>
          )}
          <div className="flex gap-2">
            <button type="button" onClick={() => setValue(emptyValue(game))} className="h-14 rounded-2xl px-5 font-semibold text-ink-500 ring-1 ring-ink-200 hover:bg-ink-50 dark:ring-ink-700 dark:hover:bg-ink-800">
              비우기
            </button>
            <button type="button" disabled={!filled || lock.pending} onClick={submit} className="h-14 flex-1 rounded-2xl bg-sage-600 text-lg font-bold text-white shadow-sm transition hover:bg-sage-500 active:scale-[0.99] disabled:opacity-50">
              {lock.pending ? "확인 중..." : "정답 제출"}
            </button>
          </div>
          <p className="text-center text-xs text-ink-400">틀릴 때마다 점수가 4~10% 깎여요 (정답에 가까울수록 덜). 형식이 틀린 답은 감점하지 않아요.</p>
        </section>

        <div className="flex justify-center">
          {confirmGiveUp ? (
            <div className="flex items-center gap-2 text-sm">
              <span className="text-ink-500">포기하면 점수 없이 정답을 보여줘요.</span>
              <button type="button" onClick={giveUp} className="rounded-full bg-clay-600 px-3.5 py-1.5 font-semibold text-white hover:bg-clay-500">
                포기하기
              </button>
              <button type="button" onClick={() => setConfirmGiveUp(false)} className="rounded-full px-3 py-1.5 font-semibold text-ink-500">
                계속 풀기
              </button>
            </div>
          ) : (
            <button type="button" onClick={() => setConfirmGiveUp(true)} className="text-sm text-ink-400 hover:text-ink-600 hover:underline">
              포기하고 정답 보기
            </button>
          )}
        </div>
        <VariantGuide meta={meta} open={guide} onClose={() => setGuide(false)} />
      </div>
    );
  }

  // ── 난이도 고르기 ──
  return (
    <div className="flex flex-col gap-5">
      <KindPicker active={kind} />
      {header}
      {resume && (
        <button type="button" onClick={() => open(resume)} className="fade-up flex items-center gap-3 rounded-2xl bg-mustard-50 px-4 py-3.5 text-left ring-1 ring-mustard-200 transition hover:-translate-y-0.5 hover:shadow-md dark:bg-mustard-950/30 dark:ring-mustard-800">
          <Icon name="hourglass" className="h-5 w-5 text-mustard-700" />
          <span className="min-w-0 flex-1 text-sm">
            <b className="text-ink-800 dark:text-ink-100">풀던 판이 있어요</b>
            <span className="block text-ink-500">{LEVEL_NAME[resume.level]} · 틀린 횟수 {resume.wrongCount}</span>
          </span>
          <span className="text-sm font-bold text-mustard-800 dark:text-mustard-200">이어서 풀기</span>
        </button>
      )}
      <section className={`${card} fade-up flex flex-col gap-4`} style={{ "--d": "60ms" } as React.CSSProperties}>
        <h2 className="text-base font-bold text-ink-800 dark:text-ink-100">난이도</h2>
        <div className="grid gap-2 sm:grid-cols-3">
          {VARIANT_LEVELS.map((lv) => (
            <button
              key={lv}
              type="button"
              onClick={() => setLevel(lv)}
              aria-pressed={level === lv}
              className={`flex flex-col items-start gap-1 rounded-2xl p-4 text-left ring-2 transition duration-200 ${level === lv ? "bg-sage-50 ring-sage-500 dark:bg-sage-950/40" : "ring-ink-200 hover:-translate-y-0.5 hover:ring-ink-300 dark:ring-ink-700"}`}
            >
              <span className="text-lg font-bold text-ink-900 dark:text-ink-50">{LEVEL_NAME[lv]}</span>
              <span className="text-sm text-ink-500">{meta.levels[lv]}</span>
              <span className="text-xs text-ink-400">기본 {LEVEL_BASE[lv]}점 · 기준 {Math.round(meta.par[lv] / 60 * 10) / 10}분</span>
            </button>
          ))}
        </div>
        {user !== undefined && !username && (
          <input value={nick} onChange={(e) => setNick(e.target.value)} maxLength={20} placeholder="닉네임 (순위에 보여요)" aria-label="닉네임" className="h-12 rounded-2xl border-2 border-ink-200 bg-paper px-4 text-[15px] focus:border-sage-500 focus:outline-none dark:border-ink-700 dark:bg-ink-950" />
        )}
        {msg && <p className="text-sm text-clay-600">{msg.text}</p>}
        <button type="button" disabled={lock.pending} onClick={() => start(level)} className="inline-flex h-14 items-center justify-center gap-2 rounded-2xl bg-sage-600 text-lg font-bold text-white shadow-sm transition hover:bg-sage-500 active:scale-[0.99] disabled:opacity-60">
          {lock.pending ? "문제 만드는 중..." : `${LEVEL_NAME[level]}으로 시작`}
          {!lock.pending && <Icon name="arrowRight" className="h-5 w-5" />}
        </button>
      </section>
      <Ranking kind={kind} level={level} tick={rankTick} />
      <VariantGuide meta={meta} open={guide} onClose={() => setGuide(false)} />
    </div>
  );
}
