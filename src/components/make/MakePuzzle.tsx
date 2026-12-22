"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createPuzzle, deletePuzzle, fetchMyPuzzles, type HintAmount, type MyPuzzle } from "@/lib/api";
import { ensureSession } from "@/lib/supabase/ensureSession";
import { useAuthUser } from "@/lib/supabase/auth";
import { useAccount } from "@/lib/useAccount";
import { HINT_LEVEL_LABEL } from "@/lib/entry";
import { CUSTOM_MESSAGE_MAX, CUSTOM_TITLE_MAX, parseSecret, validateCustom } from "@/lib/customPuzzle";
import { useSubmitLock } from "@/lib/hooks/useSubmitLock";
import { Icon, type IconName } from "../icons/Icon";
import { KIND_META, LEVEL_NAME, NUMBER_META } from "@/lib/variants/meta";
import { VARIANT_KINDS, type VariantKind, type VariantLevel } from "@/lib/variants/common";
import { KindAnswerEditor, draftAnswer, emptyDraft, type KindDraft } from "./KindAnswerEditor";

type MakeKind = VariantKind | "number";
const MAKE_KINDS: { key: MakeKind; title: string; icon: IconName }[] = [
  { key: "number", title: NUMBER_META.title, icon: "game" },
  ...VARIANT_KINDS.map((k) => ({ key: k, title: KIND_META[k].title, icon: KIND_META[k].icon as IconName })),
];
const kindTitle = (k: string) => (k === "number" ? NUMBER_META.title : KIND_META[k as VariantKind]?.title ?? k);

const card = "rounded-3xl border border-ink-200 bg-paper p-6 shadow-sm sm:p-8 dark:border-ink-800 dark:bg-ink-900";
const field = (bad?: boolean) =>
  `w-full rounded-2xl border-2 ${bad ? "border-clay-400" : "border-ink-200"} bg-paper px-4 text-[15px] focus:border-sage-500 focus:outline-none dark:border-ink-700 dark:bg-ink-950`;
const LEVELS: HintAmount[] = ["few", "normal", "many"];
const NICK_KEY = "deduzzle:nickname";

/** 문제 만들기: 비밀 숫자 · 힌트 양 · 제목 · 한마디 → 링크로 내기. 아래에 내가 만든 문제 */
export function MakePuzzle() {
  const router = useRouter();
  const user = useAuthUser();
  const { me } = useAccount(user);
  const [kind, setKind] = useState<MakeKind>("number");
  const [draft, setDraft] = useState<KindDraft>(() => emptyDraft());
  const [secret, setSecret] = useState("");
  const [show, setShow] = useState(false);
  const [level, setLevel] = useState<HintAmount>("normal");
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [nick, setNick] = useState("");
  const [isPublic, setIsPublic] = useState(true);
  const [errors, setErrors] = useState<{ secret?: string; title?: string; form?: string }>({});
  const [mine, setMine] = useState<MyPuzzle[] | null>(null);
  const { pending, run } = useSubmitLock();

  useEffect(() => {
    try {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setNick(localStorage.getItem(NICK_KEY) ?? "");
    } catch {}
  }, []);
  useEffect(() => {
    if (user === undefined) return;
    fetchMyPuzzles()
      .then(setMine)
      .catch(() => setMine([]));
  }, [user]);

  const parsed = secret ? parseSecret(secret) : null;
  const username = me?.username ?? null;

  const submit = () =>
    run(async () => {
      const s = kind === "number" ? parseSecret(secret) : null;
      const a = kind === "number" ? null : draftAnswer(kind, draft);
      const t = validateCustom({ title, message });
      const next = { secret: s && "error" in s ? s.error : a && "error" in a ? a.error : undefined, title: t ?? undefined };
      setErrors(next);
      if (next.secret || next.title) return;
      try {
        await ensureSession();
        if (!username && nick.trim()) localStorage.setItem(NICK_KEY, nick.trim());
        const common = { title: title.trim(), message: message.trim() || undefined, nickname: username ?? (nick.trim() || undefined), isPublic };
        const r =
          kind === "number"
            ? await createPuzzle({ ...common, secret, hintLevel: level })
            : await createPuzzle({ ...common, kind, answer: (a as { answer: unknown }).answer });
        router.push(`/p/${r.id}?new=1`);
      } catch (e) {
        setErrors({ form: e instanceof Error ? e.message : "만들지 못했어요." });
      }
    });

  return (
    <div className="flex flex-col gap-5">
      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          void submit();
        }}
        className={`${card} flex flex-col gap-5`}
      >
        <div className="flex flex-col gap-2">
          <span className="text-base font-bold text-ink-800 dark:text-ink-100">퍼즐 종류</span>
          <div className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1">
            {MAKE_KINDS.map((k) => (
              <button
                key={k.key}
                type="button"
                onClick={() => {
                  setKind(k.key);
                  setErrors({});
                }}
                aria-pressed={kind === k.key}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-2 text-sm font-semibold transition ${kind === k.key ? "bg-sage-600 text-white shadow-sm" : "bg-ink-100 text-ink-600 hover:bg-ink-200 dark:bg-ink-800 dark:text-ink-300"}`}
              >
                <Icon name={k.icon} className="h-4 w-4" />
                {k.title}
              </button>
            ))}
          </div>
        </div>
        <p className="text-sm leading-relaxed text-ink-500">
          {kind === "number" ? "비밀 숫자를 정하면" : "정답을 정하면"}, 그 답 하나로만 풀리는 힌트를 만들어 드려요. 링크를 받은 친구는 힌트만 보고 추리해요.
        </p>

        {kind !== "number" && (
          <div key={kind} className="fade-up flex flex-col gap-2">
            <KindAnswerEditor kind={kind} draft={draft} onChange={(d) => {
              setDraft(d);
              setErrors((x) => ({ ...x, secret: undefined }));
            }} />
            {errors.secret && <span className="text-sm text-clay-600">{errors.secret}</span>}
          </div>
        )}

        {kind === "number" && (
        <>

        <label className="flex flex-col gap-2">
          <span className="text-base font-bold text-ink-800 dark:text-ink-100">비밀 숫자</span>
          <div className="flex gap-2">
            <input
              type={show ? "text" : "password"}
              inputMode="numeric"
              autoComplete="off"
              value={secret}
              onChange={(e) => {
                setSecret(e.target.value.replace(/\D/g, "").slice(0, 8));
                setErrors((x) => ({ ...x, secret: undefined }));
              }}
              placeholder="예: 7044 (3~8자리)"
              aria-invalid={!!errors.secret}
              className={`h-14 font-mono text-2xl tracking-[0.4em] placeholder:font-sans placeholder:text-base placeholder:tracking-normal ${field(!!errors.secret)}`}
            />
            <button type="button" onClick={() => setShow((v) => !v)} className="shrink-0 rounded-2xl px-4 text-sm font-semibold text-ink-500 ring-1 ring-ink-200 hover:bg-ink-50 dark:ring-ink-700 dark:hover:bg-ink-800">
              {show ? "가리기" : "보기"}
            </button>
          </div>
          <span className={`text-sm ${errors.secret ? "text-clay-600" : "text-ink-400"}`}>
            {errors.secret ?? (parsed && !("error" in parsed) ? `${parsed.digits.length}자리 문제가 돼요` : "맨 앞자리는 0이 될 수 없어요")}
          </span>
        </label>

        <fieldset className="flex flex-col gap-2">
          <legend className="mb-2 text-base font-bold text-ink-800 dark:text-ink-100">힌트 양</legend>
          <div className="grid grid-cols-3 gap-2">
            {LEVELS.map((l) => (
              <button
                key={l}
                type="button"
                onClick={() => setLevel(l)}
                aria-pressed={level === l}
                className={`h-11 rounded-2xl text-sm font-semibold transition ${level === l ? "bg-sage-600 text-white shadow-sm" : "bg-ink-100 text-ink-600 hover:bg-ink-200 dark:bg-ink-800 dark:text-ink-300"}`}
              >
                {HINT_LEVEL_LABEL[l]}
              </button>
            ))}
          </div>
          <span className="text-xs text-ink-400">적을수록 어려워요. 힌트 적음은 꼭 필요한 힌트만 줘요.</span>
        </fieldset>
        </>
        )}

        <label className="flex flex-col gap-2">
          <span className="text-base font-bold text-ink-800 dark:text-ink-100">문제 제목</span>
          <input
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              setErrors((x) => ({ ...x, title: undefined }));
            }}
            maxLength={CUSTOM_TITLE_MAX}
            placeholder="예: 내 생일 맞혀 봐"
            aria-invalid={!!errors.title}
            className={`h-12 ${field(!!errors.title)}`}
          />
          {errors.title && <span className="text-sm text-clay-600">{errors.title}</span>}
        </label>

        <label className="flex flex-col gap-2">
          <span className="text-base font-bold text-ink-800 dark:text-ink-100">
            한마디 <span className="text-sm font-normal text-ink-400">(선택)</span>
          </span>
          <textarea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            maxLength={CUSTOM_MESSAGE_MAX}
            rows={2}
            placeholder="푸는 사람에게 남길 말 (힌트를 직접 주지는 마세요)"
            className={`py-3 ${field()}`}
          />
        </label>

        {user !== undefined && !username && (
          <label className="flex flex-col gap-2">
            <span className="text-base font-bold text-ink-800 dark:text-ink-100">출제자 이름</span>
            <input value={nick} onChange={(e) => setNick(e.target.value)} maxLength={20} placeholder="문제에 보일 이름" className={`h-12 ${field()}`} />
          </label>
        )}

        <label className="flex cursor-pointer items-start gap-3 rounded-2xl bg-ink-50 p-4 dark:bg-ink-800/60">
          <input type="checkbox" checked={isPublic} onChange={(e) => setIsPublic(e.target.checked)} className="mt-0.5 h-5 w-5 accent-sage-600" />
          <span className="flex flex-col gap-0.5">
            <span className="font-semibold text-ink-800 dark:text-ink-100">문제 게시판에 올리기</span>
            <span className="text-xs text-ink-500">끄면 링크를 받은 사람만 풀 수 있어요. 나중에 바꿀 수 있어요.</span>
          </span>
        </label>

        {errors.form && <p className="text-sm text-clay-600">{errors.form}</p>}
        <button type="submit" disabled={pending} className="inline-flex h-14 items-center justify-center gap-2 rounded-2xl bg-sage-600 text-lg font-bold text-white shadow-sm transition hover:bg-sage-500 disabled:opacity-60">
          {pending ? "힌트 만드는 중..." : "문제 만들기"}
          {!pending && <Icon name="addBox" className="h-5 w-5" strokeWidth={2.25} />}
        </button>
      </form>

      {mine && mine.length > 0 && (
        <section className={card}>
          <h2 className="mb-3 text-base font-bold text-ink-800 dark:text-ink-100">내가 만든 문제</h2>
          <ul className="flex flex-col">
            {mine.map((p) => (
              <li key={p.id} className="flex items-center gap-3 border-t border-ink-100 py-3 first:border-t-0 dark:border-ink-800">
                <Link href={`/p/${p.id}`} className="min-w-0 flex-1">
                  <span className="block truncate font-semibold text-ink-800 hover:underline dark:text-ink-100">{p.title}</span>
                  <span className="text-xs text-ink-400">
                    {p.hidden ? "숨겨짐 · " : p.is_public ? "게시판 공개 · " : "링크만 · "}
                    {kindTitle(p.kind)} · {p.kind === "number" ? `${p.digit_count}자리 · ${HINT_LEVEL_LABEL[p.hint_level]}` : LEVEL_NAME[p.hint_level as VariantLevel] ?? ""} · 도전 {p.players}명 · 성공 {p.solved}명
                  </span>
                </Link>
                <button
                  type="button"
                  onClick={async () => {
                    await deletePuzzle(p.id).catch(() => {});
                    setMine((list) => list?.filter((x) => x.id !== p.id) ?? null);
                  }}
                  className="shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold text-clay-500 hover:bg-clay-50 dark:hover:bg-clay-950"
                >
                  지우기
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
