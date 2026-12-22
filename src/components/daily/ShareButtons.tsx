"use client";

import { useRef, useState } from "react";
import { drawStoryCard, STORY_SIZE, type StoryData } from "@/lib/storyCard";
import { Icon } from "../icons/Icon";

/**
 * 결과 공유 버튼들 (정답은 공유하지 않는다)
 * - 공유하기: 휴대폰 공유창 (카카오톡·메시지·인스타 DM 등), 안 되면 링크 복사
 * - 링크 복사: 친구 도전 링크 /c/<gameId>
 * - 인스타 스토리: 9:16 결과 이미지를 공유창으로 (인스타그램 선택) 또는 저장
 */
export function ShareButtons({ gameId, text, story, path }: { gameId: string; text: string; story?: Omit<StoryData, "link">; /** 공유 주소 (기본: 친구 도전 /c/<gameId>) */ path?: string }) {
  const [note, setNote] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sharePath = path ?? `/c/${gameId}`;
  const link = () => `${window.location.origin}${sharePath}`;
  const flash = (msg: string) => {
    setNote(msg);
    setTimeout(() => setNote(null), 2200);
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(`${text}\n${link()}`);
      flash("도전 링크를 복사했어요. 카톡에 붙여 넣어 보내 보세요.");
    } catch {
      flash(link());
    }
  };

  const share = async () => {
    if (navigator.share) {
      try {
        await navigator.share({ title: "Deduzzle 도전장", text, url: link() });
        return;
      } catch (e) {
        if ((e as Error).name === "AbortError") return;
      }
    }
    copy();
  };

  const instagram = async () => {
    if (!story || !canvasRef.current) return;
    setBusy(true);
    try {
      await drawStoryCard(canvasRef.current, { ...story, link: `${window.location.host}${sharePath}` });
      const blob = await new Promise<Blob | null>((r) => canvasRef.current!.toBlob(r, "image/png"));
      if (!blob) return;
      const file = new File([blob], `deduzzle-${gameId.slice(0, 8)}.png`, { type: "image/png" });
      if (navigator.canShare?.({ files: [file] })) {
        try {
          await navigator.share({ files: [file], title: "Deduzzle", text: link() });
          return;
        } catch (e) {
          if ((e as Error).name === "AbortError") return;
        }
      }
      // 공유창이 없으면 이미지 저장 → 인스타그램 스토리에서 불러오기
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = file.name;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
      flash("스토리 이미지를 저장했어요. 인스타그램 스토리에서 불러오세요.");
    } finally {
      setBusy(false);
    }
  };

  const btn = "inline-flex h-12 items-center justify-center gap-2 rounded-2xl text-sm font-bold transition active:scale-[0.98]";
  return (
    <div className="flex flex-col gap-2">
      <canvas ref={canvasRef} className="hidden" width={STORY_SIZE.width} height={STORY_SIZE.height} />
      <div className={`grid gap-2 ${story ? "grid-cols-3" : "grid-cols-2"}`}>
        <button type="button" onClick={share} className={`${btn} bg-sage-600 text-white hover:bg-sage-500`}>
          <Icon name="external" className="h-4 w-4" />
          도전장 공유
        </button>
        <button type="button" onClick={copy} className={`${btn} bg-paper text-ink-700 ring-1 ring-ink-200 hover:bg-ink-50 dark:bg-ink-900 dark:text-ink-200 dark:ring-ink-700`}>
          <Icon name="layers" className="h-4 w-4" />
          링크 복사
        </button>
        {story && (
          <button
            type="button"
            onClick={instagram}
            disabled={busy}
            className={`${btn} text-white disabled:opacity-60`}
            style={{ background: "linear-gradient(45deg,#f9a03f,#e2336b 50%,#8a3ab9)" }}
          >
            <Icon name="camera" className="h-4 w-4" />
            {busy ? "만드는 중" : "인스타 스토리"}
          </button>
        )}
      </div>
      {note && <p role="status" className="text-center text-xs font-semibold text-sage-700 dark:text-sage-300">{note}</p>}
    </div>
  );
}
