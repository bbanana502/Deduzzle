import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageShell } from "@/components/PageShell";
import { GameRecord } from "@/components/record/GameRecord";
import { loadGameRecord } from "@/lib/server/gameRecord";
import { getAuthInfo } from "@/lib/supabase/server";
import { getAdmin } from "@/lib/server/admin";

type Props = { params: Promise<{ id: string }> };

export const dynamic = "force-dynamic";

async function load(id: string) {
  const [auth, admin] = await Promise.all([getAuthInfo(), getAdmin()]);
  return loadGameRecord(id, { userId: auth?.userId ?? null, isAdmin: !!admin });
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const r = await load((await params).id);
  if (!r) return { robots: { index: false } };
  return {
    title: `${r.nickname}님의 ${r.digitCount}자리 기록 · Deduzzle`,
    description: r.score !== null ? `${r.score.toFixed(2)}점 · 시도 ${r.attempts.length}회` : "진행 중인 게임",
    robots: { index: false },
  };
}

/** 게임 기록 한 판: 공유·문의 첨부용 링크 (/g/<id>) */
export default async function GameRecordPage({ params }: Props) {
  const record = await load((await params).id);
  if (!record) notFound();
  return (
    <PageShell>
      <GameRecord record={record} />
    </PageShell>
  );
}
