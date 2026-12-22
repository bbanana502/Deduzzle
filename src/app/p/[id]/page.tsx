import type { Metadata } from "next";
import { PageShell } from "@/components/PageShell";
import { PuzzleView } from "@/components/make/PuzzleView";
import { createAdminClient } from "@/lib/supabase/admin";

type Props = { params: Promise<{ id: string }> };

/** 링크 미리보기: "OO님이 낸 문제 · 제목" */
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const { data } = await createAdminClient()
    .from("custom_puzzles")
    .select("title, creator_name, digit_count, hidden")
    .eq("id", id)
    .maybeSingle<{ title: string; creator_name: string; digit_count: number; hidden: boolean }>();
  if (!data || data.hidden) return { title: "문제 · Deduzzle" };
  const title = `${data.creator_name}님이 낸 문제: ${data.title}`;
  const description = `${data.digit_count}자리 숫자 추리 퍼즐. 힌트만으로 비밀 숫자를 맞혀 보세요!`;
  return { title: `${title} · Deduzzle`, description, openGraph: { title, description }, twitter: { title, description } };
}

export default async function PuzzlePage({ params }: Props) {
  const { id } = await params;
  return (
    <PageShell>
      <PuzzleView id={id} />
    </PageShell>
  );
}
