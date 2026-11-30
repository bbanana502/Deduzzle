/**
 * Deduzzle 로고: D의 둥근 몸통이 돋보기 렌즈, 오른쪽 아래 꼬리가 손잡이,
 * 안쪽 초록 타일은 추리로 찾아낸 정답 자리. src/app/icon.svg 와 같은 도형.
 */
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
      <g transform="translate(-1.5 -1.5)">
        <path d="M42.5 43.5 L51.5 52.5" stroke="#fff" strokeWidth="7.5" strokeLinecap="round" />
        <path d="M13 14 H31 A18 18 0 0 1 31 50 H13 Z" fill="#fff" />
        <rect x="25" y="26" width="12" height="12" rx="3.5" fill="#34d399" />
      </g>
    </svg>
  );
}
