// 크림 타일 = 글자의 뼈대, 진한 세이지 = 맞힌 칸, 머스터드 = 자리만 다른 칸.
// D(Deduzzle)와 A(Admin)는 같은 타일·같은 포인트 칸에 크림 타일 배치만 다르다.
const WHITE_TILES: Record<"D" | "A", [number, number][]> = {
  D: [
    [12, 12], [22.3, 12], [32.6, 12],
    [12, 22.3], [12, 32.6],
    [12, 42.9], [22.3, 42.9], [32.6, 42.9],
  ],
  A: [
    [22.3, 12], [32.6, 12],
    [12, 22.3],
    [12, 32.6], [22.3, 32.6], [32.6, 32.6],
    [12, 42.9], [42.9, 42.9],
  ],
};

/** Deduzzle 로고: 둥근 게임 타일로 쌓은 D (src/app/icon.svg 와 같은 도형). letter="A"면 관리자용 A */
export function Logo({ size = 40, className, letter = "D" }: { size?: number; className?: string; letter?: "D" | "A" }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 64 64"
      width={size}
      height={size}
      className={className}
      role="img"
      aria-label={letter === "A" ? "Deduzzle 관리자 로고" : "Deduzzle 로고"}
    >
      <defs>
        <linearGradient id="deduzzle-logo-bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#9bb48e" />
          <stop offset="1" stopColor="#5f7c55" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="16" fill="url(#deduzzle-logo-bg)" />
      <g fill="#fffcf3">
        {WHITE_TILES[letter].map(([x, y]) => (
          <rect key={`${x}-${y}`} x={x} y={y} width="9" height="9" rx="2.9" />
        ))}
      </g>
      <rect x="42.9" y="22.3" width="9" height="9" rx="2.9" fill="#34452f" />
      <rect x="42.9" y="32.6" width="9" height="9" rx="2.9" fill="#ecc95a" />
    </svg>
  );
}
