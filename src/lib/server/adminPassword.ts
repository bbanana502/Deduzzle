import "server-only";
import { createHmac, scryptSync, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { createClient } from "@/lib/supabase/server";

// 관리자 로그인 = 2단계
//   1) 관리자 Google 계정(ADMIN_EMAIL)으로 로그인돼 있어야 하고
//   2) 추가 인증 비밀번호를 맞혀야 한다.
// 통과하면 그 Google 계정(user id)에 묶인 서명 쿠키를 준다 (1시간, 화면에서 연장 가능). Google에서 로그아웃하거나 다른 계정으로 바꾸면 관리자 권한도 끊긴다.
// 비밀번호 원문은 어디에도 저장하지 않는다. 환경변수(.env.local · Vercel)에만 둔다 — git에는 올라가지 않는다.
//   ADMIN_EMAIL           관리자 Google 계정 이메일
//   ADMIN_PASSWORD_HASH   scrypt:<salt>:<hash> (base64url. $ 를 쓰지 않는 건 .env 에서 변수로 풀리기 때문)
//   ADMIN_SESSION_SECRET  로그인 쿠키 서명 키 (무작위 문자열)
//   ADMIN_PASSWORD_HINT   (선택) 비밀번호 힌트 — 로그인 화면 이스터 에그로만 보인다

export const ADMIN_COOKIE = "dz_admin";
/** 관리자 로그인 유지 시간 (TTL). 화면에서 남은 시간을 보여주고 [연장]으로 다시 늘릴 수 있다 */
export const ADMIN_SESSION_MINUTES = 60;

function config() {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const hash = process.env.ADMIN_PASSWORD_HASH;
  const secret = process.env.ADMIN_SESSION_SECRET;
  return email && hash && secret && secret.length >= 32 ? { email, hash, secret } : null;
}

export function adminPasswordHint(): string | null {
  return process.env.ADMIN_PASSWORD_HINT?.trim() || null;
}

export function adminPasswordEnabled() {
  return config() !== null;
}

function safeEqual(a: Buffer, b: Buffer) {
  return a.length === b.length && timingSafeEqual(a, b);
}

/** 지금 로그인한 Google 계정 (게스트·로그인 안 함이면 null) */
export async function getGoogleUser(): Promise<{ id: string; email: string } | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();
  const c = data?.claims;
  if (error || !c?.sub || c.is_anonymous || typeof c.email !== "string" || !c.email) return null;
  return { id: c.sub, email: c.email.toLowerCase() };
}

/** 이 Google 계정이 관리자 계정인지 */
export function isAdminEmail(email: string) {
  const c = config();
  return !!c && safeEqual(Buffer.from(email.trim().toLowerCase()), Buffer.from(c.email));
}

/** 추가 인증 비밀번호가 맞는지 */
export function checkAdminPassword(password: string): boolean {
  const c = config();
  if (!c) return false;
  const [scheme, salt, expected] = c.hash.split(":");
  if (scheme !== "scrypt" || !salt || !expected) return false;
  const actual = scryptSync(password, Buffer.from(salt, "base64url"), 64);
  return safeEqual(actual, Buffer.from(expected, "base64url"));
}

/** 서명 키에 비밀번호 해시도 섞는다: 비밀번호를 바꾸면 예전 로그인 쿠키가 모두 끊긴다 */
function sign(payload: string, c: { secret: string; hash: string }) {
  return createHmac("sha256", `${c.secret}:${c.hash}`).update(payload).digest("base64url");
}

/** 관리자 화면이 열려 있는 동안 화면이 이 간격보다 자주 "아직 열려 있음" 신호를 보낸다 */
export const ADMIN_HEARTBEAT_SECONDS = 30;
/** 신호가 이만큼 끊기면(탭·브라우저를 닫음) 관리자 로그인이 끝난다 */
const ADMIN_IDLE_MS = 90_000;

async function writeCookie(c: { secret: string; hash: string }, exp: number, userId: string) {
  // 값: 만료시각.사용자id.마지막신호시각.서명
  const payload = `${exp}.${userId}.${Date.now()}`;
  (await cookies()).set(ADMIN_COOKIE, `${payload}.${sign(payload, c)}`, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    // maxAge 없음: 브라우저를 닫으면 쿠키도 사라진다
  });
}

/** 2단계를 모두 통과했을 때: 그 Google 계정에 묶인 쿠키를 심는다 (httpOnly: 화면 스크립트가 읽을 수 없음) */
export async function startAdminSession(userId: string) {
  const c = config();
  if (!c) return;
  await writeCookie(c, Date.now() + ADMIN_SESSION_MINUTES * 60_000, userId);
}

/** 관리자 화면이 열려 있다는 신호: 만료 시각은 그대로 두고 마지막 신호 시각만 새로 */
export async function touchAdminSession(a: { userId: string; expiresAt: number }) {
  const c = config();
  if (!c) return;
  await writeCookie(c, a.expiresAt, a.userId);
}

export async function endAdminSession() {
  (await cookies()).delete(ADMIN_COOKIE);
}

/**
 * 관리자 확인: 쿠키 서명·만료가 맞고, 최근 90초 안에 관리자 화면의 신호가 있었고,
 * 지금 로그인한 Google 계정이 쿠키를 받은 바로 그 관리자 계정이어야 한다.
 * 비밀번호·서명 키를 바꾸거나 Google 계정을 바꾸면 무효.
 */
export async function adminFromCookie(): Promise<{ userId: string; email: string; expiresAt: number } | null> {
  const c = config();
  if (!c) return null;
  const raw = (await cookies()).get(ADMIN_COOKIE)?.value;
  if (!raw) return null;
  const i = raw.lastIndexOf(".");
  const payload = raw.slice(0, i);
  const sig = raw.slice(i + 1);
  if (!safeEqual(Buffer.from(sig), Buffer.from(sign(payload, c)))) return null;
  const [expRaw, userId, seenRaw] = payload.split(".");
  const exp = Number(expRaw);
  const seen = Number(seenRaw);
  const now = Date.now();
  if (!userId || !Number.isFinite(exp) || exp < now) return null;
  // 관리자 화면을 닫아서 신호가 끊겼으면 끝
  if (!Number.isFinite(seen) || now - seen > ADMIN_IDLE_MS) return null;

  const google = await getGoogleUser();
  if (!google || google.id !== userId || !isAdminEmail(google.email)) return null;
  return { userId, email: google.email, expiresAt: exp };
}
