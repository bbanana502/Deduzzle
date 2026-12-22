import { NextResponse } from "next/server";
import { toQwerty } from "@/lib/qwerty";
import { adminPasswordEnabled, adminPasswordHint, checkAdminPassword, endAdminSession, getGoogleUser, isAdminEmail, startAdminSession } from "@/lib/server/adminPassword";
import { jsonError } from "@/lib/server/http";

// 비밀번호 대입 방지: IP마다 15분에 10번까지. (서버 인스턴스마다 따로 세므로 완벽하진 않다 — 비밀번호는 길게)
const WINDOW_MS = 15 * 60_000;
const MAX_TRIES = 10;
const tries = new Map<string, { count: number; since: number }>();

function tooMany(ip: string) {
  const now = Date.now();
  const t = tries.get(ip);
  if (!t || now - t.since > WINDOW_MS) {
    tries.set(ip, { count: 1, since: now });
    return false;
  }
  t.count++;
  return t.count > MAX_TRIES;
}

/**
 * 관리자 로그인 2단계: 관리자 Google 계정으로 로그인한 상태에서 { password }.
 * 성공하면 그 Google 계정에 묶인 관리자 쿠키를 준다.
 */
export async function POST(request: Request) {
  if (!adminPasswordEnabled()) return jsonError("관리자 로그인이 설정되지 않았어요.", 404);
  const google = await getGoogleUser();
  if (!google) return jsonError("먼저 관리자 Google 계정으로 로그인해 주세요.", 401);
  if (!isAdminEmail(google.email)) return jsonError("관리자 Google 계정이 아니에요.", 403);

  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (tooMany(`${ip}|${google.id}`)) return jsonError("시도가 너무 많아요. 15분 뒤에 다시 해 주세요.", 429);

  const body = await request.json().catch(() => null);
  const password = typeof body?.password === "string" ? body.password : "";
  // 틀렸을 때 바로 답하지 않는다 (대입 속도 늦추기)
  await new Promise((r) => setTimeout(r, 400));
  // 영타 고정: 한글 자판으로 친 값도 같은 자리의 영문으로 바꿔 확인한다
  if (!password || password.length > 200 || !(checkAdminPassword(toQwerty(password)) || checkAdminPassword(password))) {
    return jsonError("인증 비밀번호가 맞지 않아요.", 401);
  }
  tries.delete(`${ip}|${google.id}`);
  await startAdminSession(google.id);
  return NextResponse.json({ ok: true });
}

/** 비밀번호 힌트 (로그인 화면 구석의 이스터 에그가 부른다) */
export function GET() {
  const hint = adminPasswordEnabled() ? adminPasswordHint() : null;
  if (!hint) return jsonError("없어요.", 404);
  return NextResponse.json({ hint }, { headers: { "Cache-Control": "no-store" } });
}

/** 관리자 로그아웃 */
export async function DELETE() {
  await endAdminSession();
  return new NextResponse(null, { status: 204 });
}
