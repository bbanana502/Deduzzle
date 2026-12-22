import { adminFromCookie, adminPasswordEnabled, endAdminSession, startAdminSession, touchAdminSession } from "@/lib/server/adminPassword";
import { jsonError, jsonNoStore } from "@/lib/server/http";

/** 관리자 로그인 남은 시간 + "관리자 화면이 아직 열려 있음" 신호 (30초마다) */
export async function GET() {
  const a = adminPasswordEnabled() ? await adminFromCookie() : null;
  if (!a) return jsonError("관리자 로그인이 필요합니다.", 401);
  await touchAdminSession(a);
  return jsonNoStore({ expiresAt: a.expiresAt });
}

/** 관리자 화면을 떠날 때 (navigator.sendBeacon 은 POST라 쿼리로 구분) */
export async function DELETE() {
  await endAdminSession();
  return new Response(null, { status: 204 });
}

/** 연장: 아직 유효한 관리자 로그인만 다시 1시간으로 (만료된 뒤에는 다시 로그인해야 한다) */
export async function POST() {
  const a = adminPasswordEnabled() ? await adminFromCookie() : null;
  if (!a) return jsonError("관리자 로그인이 끝났어요. 다시 로그인해 주세요.", 401);
  await startAdminSession(a.userId);
  const next = await adminFromCookie();
  return jsonNoStore({ expiresAt: next?.expiresAt ?? Date.now() });
}
