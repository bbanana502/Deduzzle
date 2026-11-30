import "server-only";
import { readFileSync } from "node:fs";
import { join } from "node:path";

/** next/og(ImageResponse)에서 쓰는 로고. src/app/icon.svg 를 그대로 읽어 도형을 한 벌만 유지한다. */
export function logoDataUri() {
  const svg = readFileSync(join(process.cwd(), "src/app/icon.svg"));
  return `data:image/svg+xml;base64,${svg.toString("base64")}`;
}
