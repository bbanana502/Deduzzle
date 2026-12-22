"use client";

import { LoadingFrame, Skeleton } from "./Skeleton";

const card = "rounded-3xl border border-ink-200 bg-paper shadow-sm dark:border-ink-800 dark:bg-ink-900";

/** 표 모양 (리더보드·관리자 기록 목록) */
export function TableSkeleton({ rows = 8 }: { rows?: number }) {
  return (
    <div className="flex flex-col">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex items-center gap-3 border-t border-ink-100 px-4 py-3 dark:border-ink-800">
          <Skeleton className="h-5 w-8" />
          <Skeleton className="h-5 flex-1" />
          <Skeleton className="h-5 w-14" />
          <Skeleton className="hidden h-5 w-16 sm:block" />
          <Skeleton className="hidden h-5 w-12 sm:block" />
        </div>
      ))}
    </div>
  );
}

/** 홈의 작은 랭킹 카드 목록 */
export function ListSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div className="flex flex-col gap-2.5" aria-hidden>
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex justify-between gap-3">
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-4 w-12" />
        </div>
      ))}
    </div>
  );
}

/** /leaderboard 전체 */
export function LeaderboardSkeleton() {
  return (
    <LoadingFrame label="리더보드 불러오는 중">
      <div className={`${card} flex flex-col gap-4 p-5`}>
        {[6, 3, 3].map((n, i) => (
          <div key={i} className="flex flex-col gap-2">
            <Skeleton className="h-4 w-16" />
            <div className="flex flex-wrap gap-2">
              {Array.from({ length: n }, (_, j) => (
                <Skeleton key={j} className="h-10 w-20 rounded-full" />
              ))}
            </div>
          </div>
        ))}
      </div>
      <div className={`${card} overflow-hidden pt-4`}>
        <Skeleton className="mx-5 mb-3 h-5 w-40" />
        <TableSkeleton />
      </div>
    </LoadingFrame>
  );
}

/** 프로필 (/u/이름, /me) */
export function ProfileSkeleton() {
  return (
    <LoadingFrame label="프로필 불러오는 중">
      <div className={`${card} flex flex-col gap-4 p-6`}>
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-4 w-32" />
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {Array.from({ length: 4 }, (_, i) => (
            <Skeleton key={i} className="h-16 rounded-2xl" />
          ))}
        </div>
      </div>
      <div className={`${card} flex flex-col gap-3 p-5`}>
        {Array.from({ length: 5 }, (_, i) => (
          <div key={i} className="flex items-center gap-3">
            <Skeleton className="h-11 w-11" />
            <div className="flex flex-1 flex-col gap-1.5">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-3 w-48" />
            </div>
            <Skeleton className="h-6 w-12" />
          </div>
        ))}
      </div>
    </LoadingFrame>
  );
}

/** 게임 설정 카드 */
export function SetupSkeleton() {
  return (
    <LoadingFrame label="준비하는 중" className="mx-auto w-full max-w-md">
      <div className={`${card} flex flex-col gap-7 p-6 sm:p-8`}>
        <div className="flex flex-col gap-3">
          <Skeleton className="h-5 w-36" />
          <div className="grid grid-cols-6 gap-2">
            {Array.from({ length: 6 }, (_, i) => (
              <Skeleton key={i} className="h-14 rounded-2xl" />
            ))}
          </div>
        </div>
        <div className="flex flex-col gap-3">
          <Skeleton className="h-5 w-20" />
          <div className="grid grid-cols-3 gap-2">
            {Array.from({ length: 3 }, (_, i) => (
              <Skeleton key={i} className="h-20 rounded-2xl" />
            ))}
          </div>
        </div>
        <Skeleton className="h-16 rounded-2xl" />
      </div>
    </LoadingFrame>
  );
}

/** 게임 화면 (새로고침 뒤 서버에서 판을 다시 불러오는 동안) */
export function PlaySkeleton() {
  return (
    <LoadingFrame label="풀던 게임 불러오는 중" className="mx-auto w-full max-w-6xl px-4 pt-6">
      <div className="flex items-center justify-between">
        <Skeleton className="h-9 w-40" />
        <div className="flex gap-2">
          <Skeleton className="h-11 w-24 rounded-full" />
          <Skeleton className="h-11 w-24 rounded-full" />
        </div>
      </div>
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="flex flex-col gap-5">
          <div className={`${card} flex justify-center gap-2 p-8`}>
            {Array.from({ length: 5 }, (_, i) => (
              <Skeleton key={i} className="h-16 w-12 sm:h-20 sm:w-16" />
            ))}
          </div>
          <div className={`${card} flex flex-col gap-2 p-5`}>
            {Array.from({ length: 4 }, (_, i) => (
              <Skeleton key={i} className="h-5" />
            ))}
          </div>
        </div>
        <div className={`${card} grid grid-cols-3 gap-2 p-5`}>
          {Array.from({ length: 12 }, (_, i) => (
            <Skeleton key={i} className="h-12 rounded-full" />
          ))}
        </div>
      </div>
    </LoadingFrame>
  );
}

/** 관리자 화면 */
export function AdminSkeleton() {
  return (
    <LoadingFrame label="관리자 화면 불러오는 중">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        {Array.from({ length: 5 }, (_, i) => (
          <Skeleton key={i} className="h-20 rounded-2xl" />
        ))}
      </div>
      <div className={`${card} overflow-hidden pt-4`}>
        <TableSkeleton rows={10} />
      </div>
    </LoadingFrame>
  );
}
