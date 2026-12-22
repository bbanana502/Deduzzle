"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { fetchInquiryBoard, type BoardFilters } from "@/lib/api";
import type { BoardInquiry } from "@/lib/inquiry";
import { useSubmitLock } from "@/lib/hooks/useSubmitLock";
import { markRepliesSeen, rememberAsked, useUnreadReplies } from "@/lib/useUnreadReplies";
import { ContactForm } from "./ContactForm";
import { InquiryBoard, type BoardTab } from "./InquiryBoard";

const EMPTY: Omit<BoardFilters, "mine"> = { q: "", visibility: "all", category: "all", status: "all", sort: "new" };

export function ContactView() {
  const router = useRouter();
  const [tab, setTab] = useState<BoardTab>("all");
  const [filters, setFilters] = useState(EMPTY);
  const [search, setSearch] = useState("");
  const [items, setItems] = useState<BoardInquiry[] | null>(null);
  const [nextOffset, setNextOffset] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [tick, setTick] = useState(0);
  const more = useSubmitLock();

  // /contact?tab=mine 으로 오면 내 문의부터
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (new URLSearchParams(window.location.search).get("tab") === "mine") setTab("mine");
  }, []);

  // 검색어는 타자를 멈춘 뒤에 반영
  useEffect(() => {
    const id = setTimeout(() => setFilters((f) => (f.q === search.trim() ? f : { ...f, q: search.trim() })), 300);
    return () => clearTimeout(id);
  }, [search]);

  const unread = useUnreadReplies();
  // 내 문의를 열면 새 답변 알림을 지운다
  useEffect(() => {
    if (tab === "mine") markRepliesSeen();
  }, [tab]);

  const query: BoardFilters = { ...filters, mine: tab === "mine" };

  useEffect(() => {
    let alive = true;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setItems(null);
    setError(null);
    fetchInquiryBoard(query)
      .then((r) => {
        if (!alive) return;
        setItems(r.inquiries);
        setNextOffset(r.nextOffset);
        // 다른 기기에서 쓴 문의도 내 문의에 있으면 이 기기에서 답변 알림을 받는다
        if (r.inquiries.some((it) => it.mine)) rememberAsked();
      })
      .catch((e) => alive && setError(e instanceof Error ? e.message : "문의 게시판을 불러오지 못했어요."));
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab, filters, tick]);

  const loadMore = () =>
    more.run(async () => {
      if (nextOffset === null) return;
      try {
        const r = await fetchInquiryBoard(query, nextOffset);
        setItems((list) => [...(list ?? []), ...r.inquiries.filter((it) => !list?.some((x) => x.id === it.id))]);
        setNextOffset(r.nextOffset);
      } catch (e) {
        setError(e instanceof Error ? e.message : "문의 게시판을 불러오지 못했어요.");
      }
    });

  const filtered = !!filters.q || filters.visibility !== "all" || filters.category !== "all" || filters.status !== "all";

  return (
    <div className="flex flex-col gap-8">
      <ContactForm
        onSent={(it) => {
          rememberAsked();
          // 올린 문의의 상세 페이지로 이동 (답변·댓글을 그곳에서 이어서 본다)
          router.push(`/contact/${it.id}`);
        }}
      />
      <InquiryBoard
        tab={tab}
        onTab={setTab}
        unread={tab === "mine" ? 0 : unread}
        search={search}
        onSearch={setSearch}
        filters={filters}
        onFilters={(patch) => setFilters((f) => ({ ...f, ...patch }))}
        onReset={() => {
          setSearch("");
          setFilters(EMPTY);
        }}
        filtered={filtered}
        items={items}
        error={error}
        onRetry={() => setTick((t) => t + 1)}
        hasMore={nextOffset !== null}
        loadingMore={more.pending}
        onMore={loadMore}
      />
    </div>
  );
}
