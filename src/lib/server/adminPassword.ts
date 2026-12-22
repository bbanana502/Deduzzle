import "server-only";
import { createHmac, scryptSync, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

// 관리자 로그인 = 관리자 이메일 + 인증 비밀번호. 게임 로그인(Google·게스트)과 완전히 따로 동작한다.
// 통과하면 서명한 쿠키를 준다 (게임 계정이 바뀌어도 관리자 로그인은 그대로).
// 비밀번호 원문은 어디에도 저장하지 않는다. 환경변수(.env.local · Vercel)에만 둔다 — git에는 올라가지 않는다.
//   ADMIN_EMAIL           관리자 이메일
//   ADMIN_PASSWORD_HASH   scrypt:<salt>:<hash> (base64url. $ 를 쓰지 않는 건 .env 에서 변수로 풀리기 때문)
//   ADMIN_SESSION_SECRET  로그인 쿠키 서명 키 (무작위 문자열)
//   ADMIN_PASSWORD_HINT   (선택) 비밀번호 힌트 — 로그인 화면 이스터 에그로만 보인다

export const ADMIN_COOKIE = "dz_admin";
const SESSION_HOURS = 12;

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

/** 관리자 이메일인지 */
export function isAdminEmail(email: string) {
  const c = config();
  return !!c && safeEqual(Buffer.from(email.trim().toLowerCase()), Buffer.from(c.email));
}

/** 이메일·인증 비밀번호가 맞는지 (해시 비교는 항상 수행해서 응답 시간으로 이메일을 알아낼 수 없게) */
export function checkAdminLogin(email: string, password: string): boolean {
  const c = config();
  if (!c) return false;
  const emailOk = isAdminEmail(email);
  const [scheme, salt, expected] = c.hash.split(":");
  if (scheme !== "scrypt" || !salt || !expected) return false;
  const actual = scryptSync(password, Buffer.from(salt, "base64url"), 64);
  return safeEqual(actual, Buffer.from(expected, "base64url")) && emailOk;
}

/** 서명 키에 비밀번호 해시도 섞는다: 비밀번호를 바꾸면 예전 로그인 쿠키가 모두 끊긴다 */
function sign(payload: string, c: { secret: string; hash: string }) {
  return createHmac("sha256", `${c.secret}:${c.hash}`).update(payload).digest("base64url");
}

/** 로그인 성공 시 서명한 쿠키를 심는다 (httpOnly: 화면 스크립트가 읽을 수 없음) */
export async function startAdminSession() {
  const c = config();
  if (!c) return;
  const exp = Date.now() + SESSION_HOURS * 3600_000;
  const payload = `${exp}.${c.email}`;
  (await cookies()).set(ADMIN_COOKIE, `${payload}.${sign(payload, c)}`, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: SESSION_HOURS * 3600,
  });
}

export async function endAdminSession() {
  (await cookies()).delete(ADMIN_COOKIE);
}

/** 관리자 확인: 쿠키 서명·만료가 맞으면 관리자 이메일. 비밀번호·이메일·서명 키를 바꾸면 기존 쿠키는 모두 무효 */
export async function adminFromCookie(): Promise<{ email: string } | null> {
  const c = config();
  if (!c) return null;
  const raw = (await cookies()).get(ADMIN_COOKIE)?.value;
  if (!raw) return null;
  const i = raw.lastIndexOf(".");
  const payload = raw.slice(0, i);
  const sig = raw.slice(i + 1);
  if (!safeEqual(Buffer.from(sig), Buffer.from(sign(payload, c)))) return null;
  const dot = payload.indexOf(".");
  const exp = Number(payload.slice(0, dot));
  const email = payload.slice(dot + 1);
  if (!Number.isFinite(exp) || exp < Date.now() || email !== c.email) return null;
  return { email };
}
