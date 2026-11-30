import { ImageResponse } from "next/og";
import { logoDataUri } from "@/lib/logoDataUri";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

// iOS 홈 화면 아이콘. iOS가 모서리를 직접 둥글게 깎으므로 배경을 꽉 채운다.
export default function AppleIcon() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: "#7374ec" }}>
        <img src={logoDataUri()} width={180} height={180} alt="" />
      </div>
    ),
    size
  );
}
