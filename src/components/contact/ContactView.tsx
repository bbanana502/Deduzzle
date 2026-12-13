"use client";

import { useEffect, useState } from "react";
import { fetchMyInquiries } from "@/lib/api";
import type { Inquiry } from "@/lib/inquiry";
import { ContactForm } from "./ContactForm";
import { MyInquiries } from "./MyInquiries";

export function ContactView() {
  const [items, setItems] = useState<Inquiry[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    let alive = true;
    fetchMyInquiries()
      .then((r) => alive && setItems(r))
      .catch((e) => alive && setError(e instanceof Error ? e.message : "문의 내역을 불러오지 못했어요."));
    return () => {
      alive = false;
    };
  }, [tick]);

  return (
    <div className="flex flex-col gap-8">
      <ContactForm onSent={(it) => setItems((list) => [it, ...(list ?? [])])} />
      <MyInquiries
        items={items}
        error={error}
        onRetry={() => {
          setError(null);
          setItems(null);
          setTick((t) => t + 1);
        }}
      />
    </div>
  );
}
