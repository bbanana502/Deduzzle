import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col items-center justify-center gap-5 px-6 text-center">
      <p className="font-mono text-6xl font-bold text-ink-300 dark:text-ink-700">404</p>
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-bold text-ink-900 dark:text-ink-50">페이지를 찾을 수 없어요</h1>
        <p className="text-[15px] text-ink-500 dark:text-ink-400">주소가 바뀌었거나 없는 페이지예요.</p>
      </div>
      <div className="flex w-full flex-col gap-2">
        <Link href="/play" className="flex h-14 items-center justify-center rounded-2xl bg-sage-600 text-lg font-bold text-white hover:bg-sage-500">
          게임하러 가기
        </Link>
        <Link href="/" className="flex h-12 items-center justify-center rounded-2xl font-semibold text-ink-600 hover:bg-ink-100 dark:text-ink-300 dark:hover:bg-ink-800">
          처음 화면으로
        </Link>
      </div>
    </main>
  );
}
