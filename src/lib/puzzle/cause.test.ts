import { describe, expect, it } from "vitest";
import { causeText, findCause, type StoredHint } from "./cause";

const hints: StoredHint[] = [
  { kind: "parity", text: "첫째 자리는 짝수", pos: 0, parity: "even" },
  { kind: "sum", text: "모든 자리의 합은 10", positions: [0, 1, 2], total: 10 },
];

describe("findCause", () => {
  it("어긋나는 첫 힌트를 찾는다", () => {
    expect(findCause(hints, [3, 3, 4])).toEqual({ index: 0, text: "첫째 자리는 짝수" });
    expect(findCause(hints, [2, 3, 4])).toEqual({ index: 1, text: "모든 자리의 합은 10" });
  });
  it("모든 힌트에 맞으면 null", () => {
    expect(findCause(hints, [2, 4, 4])).toBeNull();
    expect(causeText(hints, [2, 4, 4])).toContain("아직 모르는 조건");
  });
  it("번호는 1부터", () => {
    expect(causeText(hints, [2, 3, 4])).toMatch(/^2번 힌트/);
  });
});
