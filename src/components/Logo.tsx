/** Deduzzle 로고: 돋보기(추리) 렌즈 안에 정답 타일 하나. src/app/icon.svg 와 같은 도형. */
export function Logo({ size = 40, className }: { size?: number; className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 64 64"
      width={size}
      height={size}
      className={className}
      role="img"
      aria-label="Deduzzle 로고"
    >
      <defs>
        <linearGradient id="deduzzle-logo-bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#6366f1" />
          <stop offset="1" stopColor="#4338ca" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="14" fill="url(#deduzzle-logo-bg)" />
      <rect x="20.5" y="20.5" width="13" height="13" rx="3" fill="#34d399" />
      <circle cx="27" cy="27" r="14" fill="none" stroke="#fff" strokeWidth="6" />
      <path d="M37.5 37.5 L49 49" stroke="#fff" strokeWidth="7" strokeLinecap="round" />
    </svg>
  );
}
