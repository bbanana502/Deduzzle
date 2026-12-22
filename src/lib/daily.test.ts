import { describe, expect, it } from "vitest";
import { dailyNumber, shareText, todayKey } from "./daily";

describe("오늘의 퍼즐", () => {
  it("번호는 2026-12-22가 #1", () => {
    expect(dailyNumber("2026-12-22")).toBe(1);
    expect(dailyNumber("2026-12-31")).toBe(10);
  });
  it("한국 시간 기준 날짜", () => {
    expect(todayKey(new Date("2026-12-22T15:30:00Z"))).toBe("2026-12-23");
  });
  it("공유 문구에 정답이 들어가지 않고 점수는 소수점 둘째 자리", () => {
    const t = shareText({ daily: 3, digits: 4, attempts: 2, timeMs: 130_000, score: 412.3 });
    expect(t).toContain("오늘의 퍼즐 #3");
    expect(t).toContain("2분 10초");
    expect(t).toContain("412.30점");
  });
});
