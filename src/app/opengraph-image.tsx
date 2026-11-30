import { ImageResponse } from "next/og";
import { logoDataUri } from "@/lib/logoDataUri";

export const alt = "Deduzzle — 힌트만으로 숨겨진 숫자를 추리하는 로직 퍼즐";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// 링크 공유 미리보기 이미지. 기본 폰트에 한글 글리프가 없어 이미지 안 문구는 영문으로 둔다.
export default function OpengraphImage() {
  const tiles = [
    { bg: "#6c8a60", fg: "#fffcf3", text: "4" },
    { bg: "#ddb03a", fg: "#fffcf3", text: "7" },
    { bg: "#e3ddcd", fg: "#7b7665", text: "?" },
    { bg: "#6c8a60", fg: "#fffcf3", text: "2" },
  ];

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: 40,
          background: "linear-gradient(135deg, #f5f0e3 0%, #e3eadd 100%)",
          color: "#2f3d2b",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 32 }}>
          <img src={logoDataUri()} width={140} height={140} alt="" />
          <div style={{ fontSize: 112, fontWeight: 700, letterSpacing: -3 }}>Deduzzle</div>
        </div>
        <div style={{ display: "flex", gap: 18 }}>
          {tiles.map((t, i) => (
            <div
              key={i}
              style={{
                width: 96,
                height: 112,
                borderRadius: 18,
                background: t.bg,
                color: t.fg,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: 64,
                fontWeight: 700,
              }}
            >
              {t.text}
            </div>
          ))}
        </div>
        <div style={{ fontSize: 40, color: "#57734d" }}>
          No guessing. Pure deduction.
        </div>
      </div>
    ),
    size
  );
}
