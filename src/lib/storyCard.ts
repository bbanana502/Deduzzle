// 인스타그램 스토리용 결과 이미지 (1080×1920, 9:16). 정답 숫자는 넣지 않는다 (같은 문제를 풀 사람을 위해).

export type StoryData = {
  /** 오늘의 퍼즐이면 번호 */
  daily: number | null;
  digits: number;
  levelLabel: string;
  score: number;
  attempts: number;
  timeMs: number;
  extraHints: number;
  nickname: string;
  /** 오늘의 퍼즐 순위 (있으면) */
  rank?: number | null;
  /** 이미지 아래 주소 */
  link: string;
};

export const STORY_SIZE = { width: 1080, height: 1920 };

const C = {
  page: "#f5f0e3",
  paper: "#fffcf3",
  line: "#e3ddcd",
  ink900: "#26251f",
  ink500: "#7b7665",
  ink400: "#a29c88",
  sage600: "#57734d",
  sage700: "#465d3f",
  sage50: "#f3f6f0",
  mustard300: "#e9c65c",
  mustard100: "#f9edc5",
  mustard800: "#6b4e19",
  tileDark: "#34452f",
  cream: "#fffcf3",
};

function fmtTime(ms: number) {
  const s = Math.max(0, Math.round(ms / 1000));
  const m = Math.floor(s / 60);
  return m >= 60 ? `${Math.floor(m / 60)}시간 ${m % 60}분` : m > 0 ? `${m}분 ${String(s % 60).padStart(2, "0")}초` : `${s}초`;
}

export async function drawStoryCard(canvas: HTMLCanvasElement, d: StoryData) {
  const { width: W, height: H } = STORY_SIZE;
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  try {
    await document.fonts.ready;
  } catch {}
  const family = getComputedStyle(document.body).fontFamily || "system-ui, sans-serif";
  const font = (w: number, s: number) => `${w} ${s}px ${family}`;
  const text = (s: string, x: number, y: number, f: string, color: string, align: CanvasTextAlign = "center") => {
    ctx.font = f;
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.textBaseline = "alphabetic";
    ctx.fillText(s, x, y);
    return ctx.measureText(s).width;
  };
  const box = (x: number, y: number, w: number, h: number, r: number, fill: string) => {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    ctx.fillStyle = fill;
    ctx.fill();
  };

  // 배경: 크림 + 위아래 세이지 띠
  ctx.fillStyle = C.page;
  ctx.fillRect(0, 0, W, H);
  const band = ctx.createLinearGradient(0, 0, W, 520);
  band.addColorStop(0, "#9bb48e");
  band.addColorStop(1, "#57734d");
  ctx.fillStyle = band;
  ctx.fillRect(0, 0, W, 520);

  // 로고 (둥근 타일 D)
  const ls = 150, lx = (W - ls) / 2, ly = 150, k = ls / 64;
  box(lx, ly, ls, ls, 16 * k, "rgba(255,252,243,0.18)");
  const tiles: [number, number, string][] = [
    [12, 12, C.cream], [22.3, 12, C.cream], [32.6, 12, C.cream], [12, 22.3, C.cream], [12, 32.6, C.cream],
    [12, 42.9, C.cream], [22.3, 42.9, C.cream], [32.6, 42.9, C.cream], [42.9, 22.3, C.tileDark], [42.9, 32.6, C.mustard300],
  ];
  for (const [tx, ty, c] of tiles) box(lx + tx * k, ly + ty * k, 9 * k, 9 * k, 2.9 * k, c);
  text("Deduzzle", W / 2, 400, font(800, 64), "#ffffff");
  text(d.daily ? `오늘의 퍼즐 #${d.daily}` : `${d.digits}자리 숫자 추리 퍼즐`, W / 2, 462, font(700, 36), "rgba(255,255,255,0.85)");

  // 결과 카드
  const cx = 90, cy = 440, cw = W - 180, ch = 1080;
  ctx.shadowColor = "rgba(38,37,31,0.12)";
  ctx.shadowBlur = 40;
  ctx.shadowOffsetY = 12;
  box(cx, cy, cw, ch, 56, C.paper);
  ctx.shadowColor = "transparent";

  text(`${d.nickname}님의 기록`, W / 2, cy + 110, font(700, 40), C.ink500);
  text(`${d.digits}자리 · ${d.levelLabel}`, W / 2, cy + 165, font(600, 32), C.ink400);

  // 정답은 숨긴 초록 칸 (모두 맞혔다는 표시)
  const n = d.digits, gap = 18;
  const size = Math.min(130, (cw - 120 - gap * (n - 1)) / n);
  let x = (W - (size * n + gap * (n - 1))) / 2;
  for (let i = 0; i < n; i++) {
    box(x, cy + 220, size, size * 1.1, 26, C.sage600);
    text("?", x + size / 2, cy + 220 + size * 0.78, font(800, size * 0.55), "rgba(255,255,255,0.55)");
    x += size + gap;
  }

  // 점수
  const sy = cy + 220 + size * 1.1 + 120;
  text("점수", W / 2, sy, font(700, 36), C.ink500);
  ctx.font = font(800, 190);
  const scoreLabel = d.score.toFixed(2);
  const sw = ctx.measureText(scoreLabel).width;
  text(scoreLabel, W / 2 - 24, sy + 190, font(800, 190), C.sage700);
  text("점", W / 2 + sw / 2 - 14, sy + 190, font(700, 60), C.sage700, "left");
  if (d.rank) {
    const label = `오늘 ${d.rank}위`;
    ctx.font = font(800, 40);
    const pw = ctx.measureText(label).width + 70;
    box(W / 2 - pw / 2, sy + 240, pw, 76, 38, C.mustard100);
    text(label, W / 2, sy + 291, font(800, 40), C.mustard800);
  }

  // 시도 · 시간 · 힌트
  const stats: [string, string][] = [
    ["시도", `${d.attempts}회`],
    ["걸린 시간", fmtTime(d.timeMs)],
    ["추가 힌트", `${d.extraHints}개`],
  ];
  const bw = (cw - 120 - 2 * 24) / 3;
  const by = cy + ch - 230;
  stats.forEach(([label, value], i) => {
    const bx = cx + 60 + i * (bw + 24);
    box(bx, by, bw, 170, 32, C.sage50);
    text(label, bx + bw / 2, by + 62, font(600, 32), C.ink500);
    text(value, bx + bw / 2, by + 130, font(800, value.length > 6 ? 40 : 52), C.ink900);
  });

  // 아래: 도전 문구 + 주소
  text("같은 문제, 나보다 잘 풀 수 있을까?", W / 2, 1680, font(800, 52), C.ink900);
  text(d.link.replace(/^https?:\/\//, ""), W / 2, 1760, font(700, 36), C.sage700);
}
