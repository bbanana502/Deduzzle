"use client";

import { useEffect, useRef, useState } from "react";
import { fetchMyGames, uploadInquiryPhoto, type MyGame } from "@/lib/api";
import { ensureSession } from "@/lib/supabase/ensureSession";
import { HINT_LEVEL_LABEL } from "@/lib/entry";
import { fmtScore } from "@/lib/puzzle/score";
import { MAX_ATTACHMENTS, MAX_ATTACHMENT_BYTES } from "@/lib/attachments";

export type Attached = { gameId: string | null; photos: { path: string; preview: string }[] };

const STATUS: Record<MyGame["status"], string> = { won: "다 풂", playing: "푸는 중", abandoned: "그만둠" };

/** 문의에 붙이기: 내 게임 기록 하나(링크로 남음) + 사진 최대 3장 */
export function AttachPicker({ value, onChange }: { value: Attached; onChange: (next: Attached) => void }) {
  const [games, setGames] = useState<MyGame[] | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    fetchMyGames()
      .then(setGames)
      .catch(() => setGames([]));
  }, []);

  const addPhotos = async (files: FileList | null) => {
    if (!files?.length) return;
    setError(null);
    const room = MAX_ATTACHMENTS - value.photos.length;
    const picked = [...files].slice(0, room);
    if (files.length > room) setError(`사진은 ${MAX_ATTACHMENTS}장까지 붙일 수 있어요.`);
    setUploading(true);
    try {
      await ensureSession();
      const added: Attached["photos"] = [];
      for (const f of picked) {
        if (f.size > MAX_ATTACHMENT_BYTES) {
          setError("사진은 한 장에 5MB까지 올릴 수 있어요.");
          continue;
        }
        added.push({ path: await uploadInquiryPhoto(f), preview: URL.createObjectURL(f) });
      }
      onChange({ ...value, photos: [...value.photos, ...added] });
    } catch (e) {
      setError(e instanceof Error ? e.message : "사진을 올리지 못했어요.");
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <label className="flex flex-col gap-2">
        <span className="text-base font-bold text-ink-800 dark:text-ink-100">
          게임 기록 붙이기 <span className="text-sm font-normal text-ink-400">(선택)</span>
        </span>
        <select
          value={value.gameId ?? ""}
          onChange={(e) => onChange({ ...value, gameId: e.target.value || null })}
          disabled={!games}
          className="h-12 w-full rounded-2xl border-2 border-ink-200 bg-paper px-4 text-[15px] focus:border-sage-500 focus:outline-none dark:border-ink-700 dark:bg-ink-950"
        >
          <option value="">{games === null ? "불러오는 중..." : games.length ? "붙이지 않기" : "아직 게임 기록이 없어요"}</option>
          {games?.map((g) => (
            <option key={g.id} value={g.id}>
              {new Date(g.created_at).toLocaleString("ko-KR", { month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit" })} · {g.digit_count}자리 ·{" "}
              {HINT_LEVEL_LABEL[g.hint_level] ?? ""} · {STATUS[g.status]}
              {g.score !== null ? ` · ${fmtScore(g.score)}점` : ""}
            </option>
          ))}
        </select>
        <span className="text-xs text-ink-400">고른 판의 힌트·시도 기록이 링크로 함께 남아요.</span>
      </label>

      <div className="flex flex-col gap-2">
        <span className="text-base font-bold text-ink-800 dark:text-ink-100">
          사진 붙이기 <span className="text-sm font-normal text-ink-400">(선택 · 최대 {MAX_ATTACHMENTS}장 · 관리자만 봐요)</span>
        </span>
        <div className="flex flex-wrap gap-2">
          {value.photos.map((p, i) => (
            <div key={p.path} className="relative">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={p.preview} alt={`붙인 사진 ${i + 1}`} className="h-20 w-20 rounded-xl object-cover ring-1 ring-ink-200" />
              <button
                type="button"
                onClick={() => onChange({ ...value, photos: value.photos.filter((x) => x.path !== p.path) })}
                aria-label={`사진 ${i + 1} 빼기`}
                className="absolute -right-1.5 -top-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-ink-800 text-xs font-bold text-white"
              >
                ×
              </button>
            </div>
          ))}
          {value.photos.length < MAX_ATTACHMENTS && (
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              disabled={uploading}
              className="flex h-20 w-20 flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-ink-200 text-xs font-semibold text-ink-400 hover:border-sage-400 hover:text-sage-600 disabled:opacity-60 dark:border-ink-700"
            >
              <span className="text-2xl leading-none">{uploading ? "…" : "+"}</span>
              {uploading ? "올리는 중" : "사진"}
            </button>
          )}
        </div>
        <input
          ref={fileRef}
          type="file"
          accept="image/png,image/jpeg,image/webp,image/gif"
          multiple
          hidden
          onChange={(e) => addPhotos(e.target.files)}
        />
        {error && <p className="text-sm text-clay-600">{error}</p>}
      </div>
    </div>
  );
}
