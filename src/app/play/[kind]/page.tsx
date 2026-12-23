import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageShell } from "@/components/PageShell";
import { VariantGame } from "@/components/variants/VariantGame";
import { KIND_META } from "@/lib/variants/meta";
import { VARIANT_KINDS, type VariantKind } from "@/lib/variants/common";
import { RequireLogin } from "@/components/auth/RequireLogin";

type Props = { params: Promise<{ kind: string }> };
const valid = (k: string): k is VariantKind => (VARIANT_KINDS as string[]).includes(k);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { kind } = await params;
  return valid(kind) ? { title: `${KIND_META[kind].title} · Deduzzle`, description: KIND_META[kind].short } : {};
}

export default async function VariantPage({ params }: Props) {
  const { kind } = await params;
  if (!valid(kind)) notFound();
  return (
    <PageShell>
      <RequireLogin what="퍼즐을 풀">
        <VariantGame kind={kind} />
      </RequireLogin>
    </PageShell>
  );
}
