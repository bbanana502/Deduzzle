// 대시보드 공통 계산 (관리자 요약 · 내 프로필). 날짜는 한국 시간 기준.

const KST = "Asia/Seoul";

/** 한국 시간 날짜 키 (YYYY-MM-DD) */
export function kstDay(d: Date | string) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: KST, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(d));
}

/** 오늘부터 거꾸로 n일 (오래된 날 → 오늘) */
export function lastDays(n: number, now = new Date()) {
  return Array.from({ length: n }, (_, i) => kstDay(new Date(now.getTime() - (n - 1 - i) * 86_400_000)));
}

/** "12-22" → 차트 축 이름 "12/22" */
export function shortDay(key: string) {
  const [, m, d] = key.split("-");
  return `${Number(m)}/${Number(d)}`;
}

/** 날짜별로 센다: 시작한 판(total)과 그중 푼 판(value) */
export function dailyCounts(rows: { created_at: string; status: string }[], days: string[]) {
  const map = new Map(days.map((d) => [d, { total: 0, won: 0 }]));
  for (const r of rows) {
    const e = map.get(kstDay(r.created_at));
    if (!e) continue;
    e.total++;
    if (r.status === "won") e.won++;
  }
  return days.map((d) => ({ day: d, ...map.get(d)! }));
}

/** 연속 플레이 일수: 오늘(또는 어제)부터 거꾸로 하루도 빠짐없이 푼 날 수 */
export function streakDays(dayKeys: string[], now = new Date()) {
  const set = new Set(dayKeys);
  let day = new Date(now);
  if (!set.has(kstDay(day))) day = new Date(day.getTime() - 86_400_000); // 오늘 아직 안 풀었으면 어제부터
  let n = 0;
  while (set.has(kstDay(day))) {
    n++;
    day = new Date(day.getTime() - 86_400_000);
  }
  return n;
}
