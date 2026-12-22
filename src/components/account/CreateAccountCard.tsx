"use client";

import { suggestUsername } from "@/lib/account";
import type { AuthUser } from "@/lib/supabase/auth";
import { UsernameForm } from "./UsernameForm";

/** Google로 처음 로그인했을 때: 계속 쓸 계정 이름 정하기 */
export function CreateAccountCard({ user, onCreated }: { user: AuthUser; onCreated: (username: string) => void }) {
  return (
    <div className="rise mx-auto flex w-full max-w-md flex-col gap-5 rounded-3xl border border-ink-200 bg-paper p-6 shadow-sm sm:p-8 dark:border-ink-800 dark:bg-ink-900">
      <h2 className="text-xl font-bold text-ink-900 dark:text-ink-50">계속 쓸 이름을 정해 주세요</h2>
      <UsernameForm initial={suggestUsername(user.name)} submitLabel="계정 만들기" onSaved={onCreated} />
    </div>
  );
}
