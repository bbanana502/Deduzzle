import type { Metadata } from "next";
import { PageShell } from "@/components/PageShell";
import { PuzzleView } from "@/components/make/PuzzleView";
import { createAdminClient } from "@/lib/supabase/admin";
import { KIND_META } from "@/lib/variants/meta";
import type { VariantKind } from "@/lib/variants/common";
import { RequireLogin } from "@/components/auth/RequireLogin";

type Props = { params: Promise<{ id: string }> };

/** 링크 미리보기: "OO님이 낸 문제 · 제목" */
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  type Row = { title: string; creator_name: string; digit_count: number; hidden: boolean; kind?: string };
  const load = (cols: string) => createAdminClient().from("custom_puzzles").select(cols).eq("id", id).maybeSingle<Row>();
  const first = await load("title, creator_name, digit_count, hidden, kind");
  const data = first.error?.code === "42703" ? (await load("title, creator_name, digit_count, hidden")).data : first.data;
  if (!data || data.hidden) return { title: "문제 · Deduzzle" };
  const title = `${data.creator_name}님이 낸 문제: ${data.title}`;
  const k = data.kind && data.kind !== "number" ? KIND_META[data.kind as VariantKind] : null;
  const description = k ? `${k.title} 퍼즐 · ${k.short}` : `${data.digit_count}자리 숫자 추리 퍼즐. 힌트만으로 비밀 숫자를 맞혀 보세요!`;
  return { title: `${title} · Deduzzle`, description, openGraph: { title, description }, twitter: { title, description } };
}

export default async function PuzzlePage({ params }: Props) {
  const { id } = await params;
  return (
    <PageShell>
      <RequireLogin what="문제를 풀">
        <PuzzleView id={id} />
      </RequireLogin>
    </PageShell>
  );
}
