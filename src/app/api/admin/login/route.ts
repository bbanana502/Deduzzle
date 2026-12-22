import { NextResponse } from "next/server";
import { adminPasswordEnabled, adminPasswordHint, checkAdminLogin, endAdminSession, startAdminSession } from "@/lib/server/adminPassword";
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

/** 관리자 로그인: { email, password } (게임 로그인과 상관없음) */
export async function POST(request: Request) {
  if (!adminPasswordEnabled()) return jsonError("관리자 로그인이 설정되지 않았어요.", 404);
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (tooMany(ip)) return jsonError("시도가 너무 많아요. 15분 뒤에 다시 해 주세요.", 429);

  const body = await request.json().catch(() => null);
  const email = typeof body?.email === "string" ? body.email : "";
  const password = typeof body?.password === "string" ? body.password : "";
  // 틀렸을 때 바로 답하지 않는다 (대입 속도 늦추기)
  await new Promise((r) => setTimeout(r, 400));
  if (!email || !password || password.length > 200 || !checkAdminLogin(email, password)) {
    return jsonError("이메일 또는 인증 비밀번호가 맞지 않아요.", 401);
  }
  tries.delete(ip);
  await startAdminSession();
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
