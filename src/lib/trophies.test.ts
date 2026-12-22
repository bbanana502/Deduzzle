import { describe, expect, it } from "vitest";
import { computeTrophies } from "./trophies";
import type { GameRecord } from "./account";

const g = (p: Partial<GameRecord>): GameRecord => ({
  id: Math.random().toString(),
  digit_count: 4,
  hint_level: "normal",
  status: "won",
  score: 300,
  attempts: 2,
  extra_hints: 1,
  time_ms: 200_000,
  created_at: "2026-12-22T00:00:00Z",
  finished_at: "2026-12-22T00:03:20Z",
  ...p,
});
const earned = (t: ReturnType<typeof computeTrophies>) => t.filter((x) => x.earned).map((x) => x.id);

describe("computeTrophies", () => {
  it("기록이 없으면 하나도 없음", () => {
    expect(earned(computeTrophies([], 0))).toEqual([]);
  });
  it("조건별로 받는다", () => {
    const t = computeTrophies([g({ attempts: 1 }), g({ extra_hints: 0, hint_level: "few", digit_count: 7, score: 520, time_ms: 100_000 })], 3);
    expect(earned(t).sort()).toEqual(["big", "first", "nohint", "oneshot", "score500", "speed", "streak3"].sort());
  });
  it("푸는 중인 판은 세지 않는다", () => {
    expect(earned(computeTrophies([g({ status: "playing", score: null, attempts: 1 })], 0))).toEqual([]);
  });
});
