/**
 * Deduzzle 로고: D 뒤에 이어지는 칸을 하나씩 맞춰 가는 모습.
 * 초록 = 맞음, 노랑 = 숫자는 있지만 자리가 다름, 점선 = 아직 추리 중.
 * src/app/icon.svg 와 같은 도형.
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
      <path
        fill="#fff"
        fillRule="evenodd"
        d="M7 20 H13 A12 12 0 0 1 13 44 H7 Z M13 26 V38 A6 6 0 0 0 13 26 Z"
      />
      <rect x="28" y="22" width="8.5" height="20" rx="2.6" fill="#34d399" />
      <rect x="38.5" y="22" width="8.5" height="20" rx="2.6" fill="#fbbf24" />
      <rect
        x="50"
        y="23"
        width="6.5"
        height="18"
        rx="2"
        fill="none"
        stroke="#fff"
        strokeOpacity=".8"
        strokeWidth="2"
        strokeDasharray="3 2.2"
      />
    </svg>
  );
}
