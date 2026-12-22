"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { fetchInquiryBoard, type BoardFilters } from "@/lib/api";
import type { BoardInquiry } from "@/lib/inquiry";
import { useSubmitLock } from "@/lib/hooks/useSubmitLock";
import { markRepliesSeen, rememberAsked, useUnreadReplies } from "@/lib/useUnreadReplies";
import { Icon } from "../icons/Icon";
import { InquiryBoard, type BoardTab } from "./InquiryBoard";

const EMPTY: Omit<BoardFilters, "mine"> = { q: "", visibility: "all", category: "all", status: "all", sort: "new" };

export function ContactView() {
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
    <div className="flex flex-col gap-6">
      <Link
        href="/contact/new"
        className="fade-up group flex items-center gap-4 rounded-3xl bg-sage-600 p-5 text-white shadow-sm transition duration-300 hover:-translate-y-0.5 hover:bg-sage-500 hover:shadow-lg sm:p-6"
      >
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/15 transition duration-300 group-hover:scale-110 group-hover:rotate-[-6deg]">
          <Icon name="edit" className="h-6 w-6" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-lg font-bold">문의하기</span>
          <span className="block text-sm text-white/80">오류 신고, 퍼즐·계정 문의, 제안을 남겨 주세요</span>
        </span>
        <Icon name="arrowRight" className="h-5 w-5 shrink-0 transition duration-300 group-hover:translate-x-1" />
      </Link>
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
