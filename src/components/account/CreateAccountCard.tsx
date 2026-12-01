"use client";

import { suggestUsername } from "@/lib/account";
import type { AuthUser } from "@/lib/supabase/auth";
import { UsernameForm } from "./UsernameForm";

/** Google로 처음 로그인했을 때: 계속 쓸 계정 이름 정하기 */
export function CreateAccountCard({ user, onCreated }: { user: AuthUser; onCreated: (username: string) => void }) {
  return (
    <div className="rise mx-auto flex w-full max-w-md flex-col gap-5 rounded-3xl border border-ink-200 bg-paper p-6 shadow-sm sm:p-8 dark:border-ink-800 dark:bg-ink-900">
      <div className="flex flex-col gap-1.5">
        <span className="w-fit rounded-full bg-sage-100 px-3 py-1 text-xs font-bold text-sage-700 dark:bg-sage-900 dark:text-sage-200">계정 만들기</span>
        <h2 className="text-xl font-bold text-ink-900 dark:text-ink-50">계속 쓸 이름을 정해 주세요</h2>
        <p className="text-sm leading-relaxed text-ink-500 dark:text-ink-400">
          이 이름으로 모든 게임이 기록돼요.
          <br />
          프로필에서 내 통계와 게임 기록을 볼 수 있어요.
        </p>
      </div>
      <UsernameForm initial={suggestUsername(user.name)} submitLabel="계정 만들기" onSaved={onCreated} />
    </div>
  );
}
