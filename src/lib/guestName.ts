import type { AuthUser } from "@/lib/supabase/auth";

/**
 * 게스트 이름: guest + 숫자 4자리. 게스트는 기록이 계정에 남지 않으므로 닉네임을 따로 받지 않고
 * 사용자 id에서 정해진 번호를 쓴다 (같은 게스트 세션이면 항상 같은 이름).
 */
export function guestName(userId: string) {
  const n = parseInt(userId.replace(/-/g, "").slice(-8), 16) % 10000;
  return `guest${String(Number.isFinite(n) ? n : 0).padStart(4, "0")}`;
}

/** 순위·기록에 보일 이름: 계정 이름 > (게스트) guest번호 > Google 이름 */
export function playerName(user: Pick<AuthUser, "id" | "isAnonymous" | "name"> | null | undefined, username: string | null | undefined) {
  if (username) return username;
  if (!user) return null;
  if (user.isAnonymous) return guestName(user.id);
  return user.name?.trim().slice(0, 20) || guestName(user.id);
}
