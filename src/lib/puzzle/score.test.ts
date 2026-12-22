import { describe, it, expect } from "vitest";
import { calculateScore, closeness, fmtScore, timeFactor, wrongFactor } from "./score";

const base = { digitCount: 5, extraHintsUsed: 0, wrongGuesses: 0 };
const PAR5 = 5 * 60_000;

describe("calculateScore", () => {
  it("기준시간에 감점 없이 풀면 100 × 자릿수", () => {
    expect(calculateScore({ ...base, timeMs: PAR5 })).toBe(500);
  });

  it("시간 계수는 0초 1.5, 기준시간 1.0, 아주 느리면 0.5에 가까워진다", () => {
    expect(timeFactor(5, 0)).toBe(1.5);
    expect(timeFactor(5, PAR5)).toBe(1);
    expect(timeFactor(5, PAR5 * 1000)).toBeLessThan(0.51);
  });

  it("빨리 풀수록 점수가 높고, 1ms 차이도 점수가 갈린다", () => {
    const a = calculateScore({ ...base, timeMs: 100_000 });
    const b = calculateScore({ ...base, timeMs: 100_500 });
    expect(a).toBeGreaterThan(b);
  });

  it("오답 ×0.90, 추가 힌트 ×0.92, 원인 보기 ×0.95", () => {
    expect(calculateScore({ ...base, timeMs: PAR5, wrongGuesses: 1 })).toBe(450);
    expect(calculateScore({ ...base, timeMs: PAR5, extraHintsUsed: 1 })).toBe(460);
    expect(calculateScore({ ...base, timeMs: PAR5, causeReveals: 1 })).toBe(475);
  });

  it("힌트 양 비율: 적음 100% · 보통 80% · 많음 60%", () => {
    const at = (level: "few" | "normal" | "many") => calculateScore({ ...base, timeMs: PAR5, level });
    expect([at("few"), at("normal"), at("many")]).toEqual([500, 400, 300]);
  });

  it("소수점 둘째 자리로 반올림", () => {
    const s = calculateScore({ ...base, timeMs: 123_456, wrongGuesses: 2 });
    expect(Math.round(s * 100) / 100).toBe(s);
    expect(fmtScore(s)).toMatch(/^\d+\.\d{2}$/);
  });

  it("오답은 정답에 가까울수록 덜 깎인다 (10% → 4%에 가까움)", () => {
    expect(wrongFactor(0)).toBeCloseTo(0.9);
    expect(wrongFactor(0.8)).toBeCloseTo(0.948);
    const far = calculateScore({ ...base, timeMs: PAR5, wrongGuesses: 1, wrongCloseness: [0] });
    const near = calculateScore({ ...base, timeMs: PAR5, wrongGuesses: 1, wrongCloseness: [0.8] });
    expect(far).toBe(450);
    expect(near).toBe(474);
  });

  it("가까운 정도를 모르면(게임 중) 가장 큰 감점으로 본다", () => {
    expect(calculateScore({ ...base, timeMs: PAR5, wrongGuesses: 2 })).toBe(calculateScore({ ...base, timeMs: PAR5, wrongGuesses: 2, wrongCloseness: [0, 0] }));
  });

  it("closeness: 자리까지 맞은 칸 비율", () => {
    expect(closeness([1, 2, 3, 4, 5], [1, 2, 3, 9, 9])).toBe(0.6);
    expect(closeness([5, 4, 3], [3, 4, 5])).toBeCloseTo(1 / 3);
  });
});
