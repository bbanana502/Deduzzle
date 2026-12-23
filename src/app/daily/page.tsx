import type { Metadata } from "next";
import { PageShell } from "@/components/PageShell";
import { DailyView } from "@/components/daily/DailyView";
import { RequireLogin } from "@/components/auth/RequireLogin";

export const metadata: Metadata = {
  title: "오늘의 퍼즐 · Deduzzle",
  description: "모두가 같은 숫자 추리 퍼즐을 푸는 하루 한 문제. 오늘 순위에 도전해 보세요.",
};

export default function DailyPage() {
  return (
    <PageShell>
      <RequireLogin what="오늘의 퍼즐을 풀">
        <DailyView />
      </RequireLogin>
    </PageShell>
  );
}
