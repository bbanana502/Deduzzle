// 성적표 이미지를 캔버스로 그린다. 화면 미리보기와 다운로드가 같은 그림을 쓴다.
// (시스템 한글 폰트를 그대로 쓰기 위해 서버 렌더 대신 브라우저 캔버스를 사용)

export type ReportData = {
  nickname: string;
  digitCount: number;
  difficulty: "easy" | "hard";
  answer: number[];
  score: number;
  attempts: number;
  extraHints: number;
  elapsedMs: number;
  date: Date;
  account: "google" | "guest";
  rank?: { position: number; total: number };
  stats?: { solved: number; best: number; average: number; newBest: boolean };
  verifyCode?: string;
};

const C = {
  page: "#f5f0e3",
  paper: "#fffcf3",
  line: "#e3ddcd",
  ink900: "#26251f",
  ink700: "#47443a",
  ink500: "#7b7665",
  ink400: "#a29c88",
  ink50: "#fbf9f3",
  sage600: "#57734d",
  sage700: "#465d3f",
  sage100: "#e3eadd",
  sage50: "#f3f6f0",
  mustard100: "#f9edc5",
  mustard300: "#e9c65c",
  mustard800: "#6b4e19",
  tileDark: "#34452f",
  cream: "#fffcf3",
};

export const REPORT_SIZE = { width: 1080, height: 1350 };

function fmtTime(ms: number) {
  const s = Math.max(0, Math.round(ms / 1000));
  const m = Math.floor(s / 60);
  return m >= 60 ? `${Math.floor(m / 60)}시간 ${m % 60}분` : `${m}분 ${String(s % 60).padStart(2, "0")}초`;
}

export async function drawReportCard(canvas: HTMLCanvasElement, d: ReportData) {
  const { width: W, height: H } = REPORT_SIZE;
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  try {
    await document.fonts.ready;
  } catch {}
  const family = getComputedStyle(document.body).fontFamily || "system-ui, sans-serif";
  const font = (weight: number, size: number) => `${weight} ${size}px ${family}`;
  const text = (s: string, x: number, y: number, f: string, color: string, align: CanvasTextAlign = "left") => {
    ctx.font = f;
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.textBaseline = "alphabetic";
    ctx.fillText(s, x, y);
    return ctx.measureText(s).width;
  };
  const box = (x: number, y: number, w: number, h: number, r: number, fill?: string, stroke?: string, dash?: number[]) => {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (stroke) {
      ctx.setLineDash(dash ?? []);
      ctx.lineWidth = 2;
      ctx.strokeStyle = stroke;
      ctx.stroke();
      ctx.setLineDash([]);
    }
  };
  const pill = (label: string, x: number, y: number, bg: string, fg: string, size = 26, align: "left" | "center" = "left") => {
    ctx.font = font(700, size);
    const w = ctx.measureText(label).width + size * 1.3;
    const h = size * 1.75;
    const left = align === "center" ? x - w / 2 : x;
    box(left, y, w, h, h / 2, bg);
    text(label, left + w / 2, y + h * 0.68, font(700, size), fg, "center");
    return w;
  };

  // 배경 + 종이
  ctx.fillStyle = C.page;
  ctx.fillRect(0, 0, W, H);
  box(40, 40, W - 80, H - 80, 44, C.paper, C.line);

  // 머리: 로고 + 이름 + 날짜
  const lx = 100, ly = 96, ls = 92, k = ls / 64;
  const g = ctx.createLinearGradient(lx, ly, lx + ls, ly + ls);
  g.addColorStop(0, "#9bb48e");
  g.addColorStop(1, "#5f7c55");
  box(lx, ly, ls, ls, 16 * k, undefined);
  ctx.fillStyle = g;
  ctx.fill();
  const tiles: [number, number, string][] = [
    [12, 12, C.cream], [22.3, 12, C.cream], [32.6, 12, C.cream], [12, 22.3, C.cream], [12, 32.6, C.cream],
    [12, 42.9, C.cream], [22.3, 42.9, C.cream], [32.6, 42.9, C.cream], [42.9, 22.3, C.tileDark], [42.9, 32.6, C.mustard300],
  ];
  for (const [tx, ty, c] of tiles) box(lx + tx * k, ly + ty * k, 9 * k, 9 * k, 2.9 * k, c);
  text("Deduzzle", 214, 148, font(700, 54), C.ink900);
  text("성적표 · REPORT CARD", 216, 186, font(600, 24), C.sage700);
  text(d.date.toLocaleDateString("ko-KR", { year: "numeric", month: "long", day: "numeric" }), W - 100, 148, font(500, 26), C.ink500, "right");
  ctx.fillStyle = C.line;
  ctx.fillRect(100, 236, W - 200, 2);

  // 플레이어
  text(d.nickname, 100, 326, font(800, 64), C.ink900);
  if (d.account === "google") pill("✓ Google 인증 기록", 100, 352, C.sage600, "#ffffff");
  else pill("게스트 기록", 100, 352, C.line, C.ink700);
  text(`${d.digitCount}자리 · ${d.difficulty === "easy" ? "Easy" : "Hard"} 모드`, W - 100, 326, font(600, 30), C.ink500, "right");

  // 정답 타일
  const n = d.answer.length;
  const gap = 14;
  const size = Math.min(112, (W - 200 - gap * (n - 1)) / n);
  let x = (W - (size * n + gap * (n - 1))) / 2;
  for (const digit of d.answer) {
    box(x, 446, size, size * 1.1, 20, C.sage600);
    text(String(digit), x + size / 2, 446 + size * 0.78, font(800, size * 0.6), "#ffffff", "center");
    x += size + gap;
  }

  // 점수 + 순위
  const scoreY = 446 + size * 1.1 + 56;
  text("점수", W / 2, scoreY, font(600, 28), C.ink500, "center");
  ctx.font = font(800, 150);
  const sw = ctx.measureText(String(d.score)).width;
  text(String(d.score), W / 2 - 22, scoreY + 150, font(800, 150), C.sage700, "center");
  text("점", W / 2 + sw / 2 - 6, scoreY + 150, font(700, 48), C.sage700, "left");
  if (d.stats?.newBest) pill("NEW BEST", W / 2 + sw / 2 + 60, scoreY + 60, C.mustard300, C.mustard800, 24);
  if (d.rank) pill(`${d.digitCount}자리 랭킹 ${d.rank.position}위 / ${d.rank.total}명`, W / 2, scoreY + 186, C.mustard100, C.mustard800, 28, "center");

  // 이번 판 기록 4칸
  const statY = scoreY + 262;
  const stats: [string, string][] = [
    ["시도", `${d.attempts}회`],
    ["추가 힌트", `${d.extraHints}개`],
    ["걸린 시간", fmtTime(d.elapsedMs)],
    ["오답", `${Math.max(0, d.attempts - 1)}회`],
  ];
  const bw = (W - 200 - 3 * 20) / 4;
  stats.forEach(([label, value], i) => {
    const bx = 100 + i * (bw + 20);
    box(bx, statY, bw, 128, 22, C.ink50, C.line);
    text(label, bx + bw / 2, statY + 46, font(600, 24), C.ink500, "center");
    text(value, bx + bw / 2, statY + 100, font(800, value.length > 6 ? 30 : 38), C.ink900, "center");
  });

  // 누적 기록 (로그인) / 잠금 (게스트)
  const accY = statY + 150;
  const accH = H - 80 - 70 - accY;
  if (d.account === "google" && d.stats) {
    box(100, accY, W - 200, accH, 26, C.sage50, C.sage100);
    text("내 누적 기록", 136, accY + 50, font(700, 26), C.sage700);
    const acc: [string, string][] = [
      ["푼 퍼즐", `${d.stats.solved}개`],
      ["최고 점수", `${d.stats.best}점`],
      ["평균 점수", `${d.stats.average}점`],
    ];
    const cw = (W - 200) / 3;
    acc.forEach(([label, value], i) => {
      const cx = 100 + cw * i + cw / 2;
      text(value, cx, accY + accH - 40, font(800, 40), C.ink900, "center");
      text(label, cx, accY + accH - 92, font(600, 22), C.ink500, "center");
    });
  } else {
    box(100, accY, W - 200, accH, 26, undefined, C.ink400, [10, 10]);
    // 자물쇠 + 두 줄 안내 (상자 안에 맞춰 위에서부터 배치)
    const cx = W / 2, top = accY + 26;
    ctx.lineWidth = 4;
    ctx.strokeStyle = C.ink400;
    ctx.beginPath();
    ctx.arc(cx, top + 14, 11, Math.PI, 0);
    ctx.stroke();
    box(cx - 17, top + 14, 34, 26, 6, C.ink400);
    text("Google로 로그인하면 누적 기록 · 최고 점수 · 인증 번호가", W / 2, accY + accH - 56, font(600, 25), C.ink500, "center");
    text("성적표에 함께 표시돼요", W / 2, accY + accH - 22, font(600, 25), C.ink500, "center");
  }

  // 바닥
  const fy = H - 80 - 22;
  text("deduzzle.duckdns.org", 100, fy, font(600, 24), C.ink400);
  text(d.account === "google" && d.verifyCode ? `인증 번호 ${d.verifyCode}` : "게스트 기록 · 이 브라우저에서만 보관", W - 100, fy, font(600, 24), C.ink400, "right");
}
