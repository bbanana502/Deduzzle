// 움직이는 로고: 타일이 차례로 쌓이고(D 뼈대) → 맞힌 칸 → 자리만 다른 칸이 나타난 뒤,
// 머스터드 칸이 주기적으로 뒤집히며 진한 세이지(정답)로 바뀌었다 돌아온다 = "추리해서 맞히는" 순간.
// 스타일은 globals.css 의 .alogo-* 참고. 정적인 모양은 src/app/icon.svg 와 동일.
const TILES: [number, number][] = [
  [12, 12], [22.3, 12], [32.6, 12],
  [12, 22.3], [12, 32.6],
  [12, 42.9], [22.3, 42.9], [32.6, 42.9],
];

export function AnimatedLogo({ size = 96, className = "" }: { size?: number; className?: string }) {
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} className={`alogo ${className}`} role="img" aria-label="Deduzzle 로고">
      <defs>
        <linearGradient id="alogo-bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#9bb48e" />
          <stop offset="1" stopColor="#5f7c55" />
        </linearGradient>
      </defs>
      <rect className="alogo-plate" width="64" height="64" rx="16" fill="url(#alogo-bg)" />
      {TILES.map(([x, y], i) => (
        <rect
          key={i}
          className="alogo-tile"
          style={{ "--d": `${0.15 + i * 0.05}s` } as React.CSSProperties}
          x={x}
          y={y}
          width="9"
          height="9"
          rx="2.9"
          fill="#fffcf3"
        />
      ))}
      <rect className="alogo-tile" style={{ "--d": "0.6s" } as React.CSSProperties} x="42.9" y="22.3" width="9" height="9" rx="2.9" fill="#34452f" />
      <g className="alogo-tile" style={{ "--d": "0.75s" } as React.CSSProperties}>
        <rect className="alogo-solve" x="42.9" y="32.6" width="9" height="9" rx="2.9" />
      </g>
    </svg>
  );
}
