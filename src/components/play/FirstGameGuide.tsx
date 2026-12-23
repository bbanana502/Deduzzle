"use client";

import { useEffect, useState } from "react";
import { NUMBER_META } from "@/lib/variants/meta";
import { guideSeen, VariantGuide } from "../variants/VariantGuide";
import { Icon } from "../icons/Icon";

const KEY = "number";

/** 숫자 추리 안내: 첫 판에 자동으로 열리고, [어떻게 하나요?]로 다시 본다 (그림이 움직이는 단계별 안내) */
export function FirstGameGuide() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (!guideSeen(KEY)) setOpen(true);
  }, []);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center justify-center h-10 gap-1.5 self-center rounded-full px-3.5 text-sm font-semibold text-ink-600 ring-1 ring-ink-200 transition hover:bg-ink-50 dark:text-ink-300 dark:ring-ink-700 dark:hover:bg-ink-800"
      >
        <Icon name="question" className="h-4 w-4" />
        어떻게 하나요?
      </button>
      <VariantGuide meta={{ kind: "number", title: NUMBER_META.title, guide: NUMBER_META.guide }} open={open} onClose={() => setOpen(false)} />
    </>
  );
}
