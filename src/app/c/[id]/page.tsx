import type { Metadata } from "next";
import { PageShell } from "@/components/PageShell";
import { ChallengeView } from "@/components/daily/ChallengeView";
import { createAdminClient } from "@/lib/supabase/admin";
import { RequireLogin } from "@/components/auth/RequireLogin";

type Props = { params: Promise<{ id: string }> };

/** 링크 미리보기 문구: "OO님의 도전장" */
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const { data } = await createAdminClient().from("games").select("nickname, digit_count, score, status").eq("id", id).maybeSingle<{ nickname: string; digit_count: number; score: number | null; status: string }>();
  if (!data || data.status !== "won") return { title: "도전장 · Deduzzle" };
  const title = `${data.nickname}님의 도전장 · Deduzzle`;
  const description = `${data.digit_count}자리 숫자 추리 퍼즐을 ${Number(data.score).toFixed(2)}점에 풀었어요. 같은 문제로 이겨 보세요!`;
  return { title, description, openGraph: { title, description }, twitter: { title, description } };
}

export default async function ChallengePage({ params }: Props) {
  const { id } = await params;
  return (
    <PageShell>
      <RequireLogin what="도전장을 보">
        <ChallengeView id={id} />
      </RequireLogin>
    </PageShell>
  );
}
