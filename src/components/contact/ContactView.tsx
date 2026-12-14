"use client";

import { useEffect, useState } from "react";
import { fetchInquiryBoard } from "@/lib/api";
import type { BoardInquiry } from "@/lib/inquiry";
import { useSubmitLock } from "@/lib/hooks/useSubmitLock";
import { ContactForm } from "./ContactForm";
import { InquiryBoard, type BoardTab } from "./InquiryBoard";

export function ContactView() {
  const [tab, setTab] = useState<BoardTab>("all");
  const [items, setItems] = useState<BoardInquiry[] | null>(null);
  const [cursor, setCursor] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [tick, setTick] = useState(0);
  const more = useSubmitLock();

  useEffect(() => {
    let alive = true;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setItems(null);
    setError(null);
    fetchInquiryBoard({ mine: tab === "mine" })
      .then((r) => {
        if (!alive) return;
        setItems(r.inquiries);
        setCursor(r.nextCursor);
      })
      .catch((e) => alive && setError(e instanceof Error ? e.message : "문의 게시판을 불러오지 못했어요."));
    return () => {
      alive = false;
    };
  }, [tab, tick]);

  const loadMore = () =>
    more.run(async () => {
      if (!cursor) return;
      try {
        const r = await fetchInquiryBoard({ mine: tab === "mine", before: cursor });
        setItems((list) => [...(list ?? []), ...r.inquiries.filter((it) => !list?.some((x) => x.id === it.id))]);
        setCursor(r.nextCursor);
      } catch (e) {
        setError(e instanceof Error ? e.message : "문의 게시판을 불러오지 못했어요.");
      }
    });

  return (
    <div className="flex flex-col gap-8">
      <ContactForm onSent={(it) => setItems((list) => [it, ...(list ?? [])])} />
      <InquiryBoard
        tab={tab}
        onTab={setTab}
        items={items}
        error={error}
        onRetry={() => setTick((t) => t + 1)}
        hasMore={cursor !== null}
        loadingMore={more.pending}
        onMore={loadMore}
      />
    </div>
  );
}
