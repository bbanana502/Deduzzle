import type { Metadata } from "next";
import { PageShell } from "@/components/PageShell";
import { FriendsView } from "@/components/friends/FriendsView";

export const metadata: Metadata = { title: "친구 · Deduzzle" };

export default function FriendsPage() {
  return (
    <PageShell title="친구">
      <FriendsView />
    </PageShell>
  );
}
