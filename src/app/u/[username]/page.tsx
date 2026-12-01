import type { Metadata } from "next";
import { PageShell } from "@/components/PageShell";
import { ProfileView } from "@/components/account/ProfileView";

type Props = { params: Promise<{ username: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { username } = await params;
  const name = decodeURIComponent(username);
  return { title: `${name} · Deduzzle`, description: `${name}님의 Deduzzle 프로필과 게임 기록` };
}

export default async function UserPage({ params }: Props) {
  const { username } = await params;
  return (
    <PageShell>
      <ProfileView username={decodeURIComponent(username)} />
    </PageShell>
  );
}
