"use client";

import { useEffect, useRef } from "react";

/** 되돌릴 수 없는 작업(기록 삭제) 전에 묻는 창. 브라우저 confirm 대신 화면 안 dialog */
export function ConfirmDialog({
  open,
  title,
  body,
  confirmLabel,
  busy,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  body: React.ReactNode;
  confirmLabel: string;
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      onClose={onCancel}
      className="m-auto w-[min(92vw,400px)] rounded-3xl bg-paper p-0 text-ink-800 shadow-2xl backdrop:bg-ink-900/50 dark:bg-ink-900 dark:text-ink-100"
    >
      <div className="flex flex-col gap-3 p-6">
        <h2 className="text-lg font-bold">{title}</h2>
        <div className="text-sm text-ink-500 dark:text-ink-400">{body}</div>
        <button
          type="button"
          onClick={onConfirm}
          disabled={busy}
          className="mt-2 h-12 rounded-2xl bg-clay-600 font-semibold text-white hover:bg-clay-500 disabled:opacity-60"
        >
          {busy ? "처리 중..." : confirmLabel}
        </button>
        <button type="button" onClick={onCancel} className="h-12 rounded-2xl font-medium text-ink-500 hover:bg-ink-50 dark:hover:bg-ink-800">
          취소
        </button>
      </div>
    </dialog>
  );
}
