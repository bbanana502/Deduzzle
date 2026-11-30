import { SplashDismiss } from "./SplashDismiss";

// 로고 모션(Figma '로고' 페이지 05와 동일한 순서):
// 빈 판 → D 뼈대 타일이 하나씩 → 맞힌 칸(진한 세이지) → 자리만 다른 칸(머스터드) → 워드마크 → 페이드아웃
const TILES: [number, number][] = [
  [12, 12], [22.3, 12], [32.6, 12],
  [12, 22.3], [12, 32.6],
  [12, 42.9], [22.3, 42.9], [32.6, 42.9],
];

/**
 * 첫 진입 스플래시. 서버 HTML에 바로 들어가서 JS 로딩 전에도 즉시 보이고,
 * 애니메이션은 CSS만으로 끝까지 재생된다(끝나면 opacity 0 + visibility hidden).
 * 같은 브라우저 세션에서 다시 들어오면 layout의 인라인 스크립트가 미리 숨긴다.
 */
export function Splash() {
  return (
    <div className="splash" aria-hidden>
      <svg viewBox="0 0 64 64" width="168" height="168" className="splash-logo">
        <defs>
          <linearGradient id="splash-bg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#9bb48e" />
            <stop offset="1" stopColor="#5f7c55" />
          </linearGradient>
        </defs>
        <rect className="splash-plate" width="64" height="64" rx="16" fill="url(#splash-bg)" />
        {TILES.map(([x, y], i) => (
          <rect
            key={i}
            className="splash-tile"
            style={{ animationDelay: `${0.32 + i * 0.06}s` }}
            x={x}
            y={y}
            width="9"
            height="9"
            rx="2.9"
            fill="#fffcf3"
          />
        ))}
        <rect className="splash-tile" style={{ animationDelay: "0.9s" }} x="42.9" y="22.3" width="9" height="9" rx="2.9" fill="#34452f" />
        <rect className="splash-tile" style={{ animationDelay: "1.08s" }} x="42.9" y="32.6" width="9" height="9" rx="2.9" fill="#ecc95a" />
      </svg>
      <p className="splash-word">Deduzzle</p>
      <SplashDismiss />
    </div>
  );
}
