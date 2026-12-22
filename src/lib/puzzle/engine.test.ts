import { describe, it, expect } from "vitest";
import { generatePuzzle, computeFeedback, buildReview } from "./engine";
import { solve } from "./solver";
import { deduce } from "./logic";
import { evaluateHint } from "./evaluate";
import { buildHintPool } from "./hints";
import type { HintSpec } from "./types";

// "적음"은 더 어려운 퍼즐을 오래 찾으므로(최대 2.4초) 넉넉한 제한 시간
describe("generatePuzzle", { timeout: 20000 }, () => {
  it.each([3, 4, 5, 6, 7, 8])(
    "digitCount=%i: 최소 힌트만으로 추론해서 유일한 정답에 도달하고, 어느 힌트 하나라도 빼면 추론이 막힌다",
    (digitCount) => {
      const { answer, hints, minimumRequired } = generatePuzzle(digitCount, 1);
      const required = hints.slice(0, minimumRequired);

      // 추론기로 풀리고 그 답이 정답
      const d = deduce(digitCount, required);
      expect(d.solved).toBe(true);
      expect(d.answer).toEqual(answer);

      // 전수 탐색으로도 해가 정확히 하나 (추론기가 틀린 지우기를 하지 않았는지 교차 검증)
      const r = solve(digitCount, required, 2);
      expect(r.exhausted).toBe(false);
      expect(r.solutions).toEqual([answer]);

      // 최소성: 하나라도 빼면 추론으로는 끝까지 못 감
      for (let i = 0; i < required.length; i++) {
        const without = required.filter((_, j) => j !== i);
        expect(deduce(digitCount, without).solved).toBe(false);
      }
    },
    20_000
  );

  it("모든 힌트(보너스·남은 풀 포함)는 정답에 대해 참이다", () => {
    for (let k = 0; k < 5; k++) {
      const { answer, hints, remainingPool } = generatePuzzle(5, 15);
      for (const h of [...hints, ...remainingPool]) {
        expect(evaluateHint(h, answer), h.text).toBe(true);
      }
    }
  });

  it("맨 앞자리는 0이 아니다", () => {
    for (let k = 0; k < 10; k++) {
      expect(generatePuzzle(4, 1).answer[0]).not.toBe(0);
    }
  });

  it("8자리도 시간 예산 안에 생성된다", () => {
    const start = Date.now();
    generatePuzzle(8, 1);
    expect(Date.now() - start).toBeLessThan(3000);
  }, 10_000);
});

describe("deduce", () => {
  it("힌트를 엮어 가정→모순까지 써야 풀리는 퍼즐을 푼다 (73683 예시)", () => {
    const hints: HintSpec[] = [
      { kind: "sum", text: "", positions: [1, 2, 4], total: 12 },
      { kind: "product", text: "", posA: 0, posB: 4, total: 21 },
      { kind: "equal", text: "", posA: 1, posB: 4, equal: true },
      { kind: "sum", text: "", positions: [2, 3, 4], total: 17 },
    ];
    const r = deduce(5, hints);
    expect(r.answer).toEqual([7, 3, 6, 8, 3]);
    expect(r.contradictions).toBeGreaterThan(0);
  });

  it("힌트가 모자라면 풀렸다고 하지 않는다", () => {
    const r = deduce(5, [{ kind: "sum", text: "", positions: [0, 1, 2, 3, 4], total: 20 }]);
    expect(r.solved).toBe(false);
  });
});

describe("buildHintPool", () => {
  it("중복이 있는 정답이면 중복 관련 힌트가 참으로 들어간다", () => {
    const answer = [4, 7, 7, 2];
    const pool = buildHintPool(answer);
    const dup = pool.find((h) => h.kind === "duplicate");
    expect(dup && dup.kind === "duplicate" && dup.has).toBe(true);
    expect(pool.some((h) => h.kind === "digitCount" && h.digit === 7 && h.count === 2)).toBe(true);
    for (const h of pool) expect(evaluateHint(h, answer), h.text).toBe(true);
  });
});

describe("computeFeedback (중복 숫자 포함 워들 방식)", () => {
  it("자리와 숫자가 모두 일치하면 exact, 자리만 다르면 present, 없으면 absent", () => {
    expect(computeFeedback([1, 3, 9], [1, 2, 3])).toEqual(["exact", "present", "absent"]);
  });

  it("정답에 한 번만 있는 숫자를 두 번 쓰면 하나만 present", () => {
    expect(computeFeedback([2, 2, 5], [1, 2, 3])).toEqual(["absent", "exact", "absent"]);
    expect(computeFeedback([2, 5, 2], [1, 3, 2])).toEqual(["absent", "absent", "exact"]);
    expect(computeFeedback([2, 2, 5], [1, 3, 2])).toEqual(["present", "absent", "absent"]);
  });

  it("정답에 두 번 있는 숫자는 두 칸까지 표시된다", () => {
    expect(computeFeedback([7, 7, 1, 1], [4, 1, 7, 7])).toEqual(["present", "present", "present", "absent"]);
  });
});

describe("buildReview", () => {
  it("각 시도에 대해 guess/isCorrect/feedback을 그대로 매핑한다", () => {
    const review = buildReview(
      [
        { guess: [3, 2, 1], isCorrect: false, createdAt: "t1" },
        { guess: [1, 2, 3], isCorrect: true, createdAt: "t2" },
      ],
      [1, 2, 3]
    );
    expect(review[0].feedback).toEqual(["present", "exact", "present"]);
    expect(review[1].feedback).toEqual(["exact", "exact", "exact"]);
  });
});

describe("힌트 양", { timeout: 20000 }, () => {
  it("많음일수록 힌트가 많고, 모든 힌트는 정답에 대해 참이다 (나머지 힌트 포함)", () => {
    const few = generatePuzzle(5, 1, 800, "few");
    const many = generatePuzzle(5, 1, 800, "many");
    // 퍼즐마다 최소 조합 크기가 달라서, 각 퍼즐의 최소 조합 대비로 비교한다
    expect(few.hints.length).toBe(few.minimumRequired);
    expect(many.hints.length).toBeGreaterThanOrEqual(many.minimumRequired + 4);
    for (const g of [few, many]) {
      for (const h of [...g.hints, ...g.remainingPool]) expect(evaluateHint(h, g.answer)).toBe(true);
    }
  });
});

describe("generatePuzzle (정답을 정해 둔 문제 만들기)", () => {
  it("정해 둔 정답 그대로, 힌트만으로 그 답에 도달한다", () => {
    const answer = [7, 0, 4, 4];
    const p = generatePuzzle(4, 1, 400, "normal", answer);
    expect(p.answer).toEqual(answer);
    const r = deduce(4, p.hints);
    expect(r.solved).toBe(true);
  });
});
