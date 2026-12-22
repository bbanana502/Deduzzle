"use client";

/**
 * 관리자 화면은 "비밀번호를 친 그 탭"에서만 쓴다.
 * 같은 브라우저에 관리자 로그인이 남아 있어도, 새 탭이나 플레이 화면의 [관리자]로 들어오면 비밀번호부터 다시 묻는다.
 * (sessionStorage는 탭마다 따로라서 새 탭에는 없다. 새로고침해도 그 탭에는 남는다)
 */
const KEY = "dz_admin_tab";

export function markAdminTab() {
  try {
    sessionStorage.setItem(KEY, "1");
  } catch {}
}

export function isAdminTab() {
  try {
    return sessionStorage.getItem(KEY) === "1";
  } catch {
    return false;
  }
}

export function clearAdminTab() {
  try {
    sessionStorage.removeItem(KEY);
  } catch {}
}
