import { describe, expect, it } from "vitest";
import { dailyCounts, kstDay, lastDays, shortDay, streakDays } from "./dashboard";

describe("dashboard", () => {
  const now = new Date("2026-12-22T03:00:00Z"); // 한국 12/22 12시
  it("한국 시간 날짜", () => {
    expect(kstDay("2026-12-21T16:00:00Z")).toBe("2026-12-22"); // UTC 16시 = 한국 다음날 1시
    expect(lastDays(3, now)).toEqual(["2026-12-20", "2026-12-21", "2026-12-22"]);
    expect(shortDay("2026-12-02")).toBe("12/2");
  });
  it("날짜별 시작·푼 판", () => {
    const rows = [
      { created_at: "2026-12-22T01:00:00Z", status: "won" },
      { created_at: "2026-12-22T02:00:00Z", status: "playing" },
      { created_at: "2026-12-20T02:00:00Z", status: "won" },
    ];
    expect(dailyCounts(rows, lastDays(3, now))).toEqual([
      { day: "2026-12-20", total: 1, won: 1 },
      { day: "2026-12-21", total: 0, won: 0 },
      { day: "2026-12-22", total: 2, won: 1 },
    ]);
  });
  it("연속 플레이 일수 (오늘 아직 안 풀었으면 어제부터)", () => {
    expect(streakDays(["2026-12-22", "2026-12-21", "2026-12-20"], now)).toBe(3);
    expect(streakDays(["2026-12-21", "2026-12-20"], now)).toBe(2);
    expect(streakDays(["2026-12-20"], now)).toBe(0);
  });
});
