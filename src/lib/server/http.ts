import "server-only";
import { NextResponse } from "next/server";

/** API 오류 응답 (본문 형식은 클라이언트 handle()과 맞춘다: { error }) */
export function jsonError(message: string, status: number) {
  return NextResponse.json({ error: message }, { status, headers: { "Cache-Control": "no-store" } });
}

/** 캐시하면 안 되는(사용자마다 다른) 응답 */
export function jsonNoStore(body: unknown, init?: { status?: number }) {
  return NextResponse.json(body, { status: init?.status ?? 200, headers: { "Cache-Control": "no-store" } });
}

/** 동시에 두 번 처리되려던 요청 (더블 클릭 등). 먼저 들어온 요청만 반영됐다는 뜻 */
export const DUPLICATE_REQUEST = "같은 요청이 이미 처리됐어요. 화면을 확인해 주세요.";
