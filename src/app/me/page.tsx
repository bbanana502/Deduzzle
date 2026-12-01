import type { Metadata } from "next";
import { PageShell } from "@/components/PageShell";
import { MyAccount } from "@/components/account/MyAccount";

export const metadata: Metadata = { title: "내 프로필 · Deduzzle" };

export default function MePage() {
  return (
    <PageShell>
      <MyAccount />
    </PageShell>
  );
}
