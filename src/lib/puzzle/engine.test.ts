import { describe, it, expect } from "vitest";
import { generatePuzzle, computeFeedback, buildReview } from "./engine";
import { solve, isUnique } from "./solver";
import { evaluateHint } from "./evaluate";
import { buildHintPool } from "./hints";

describe("generatePuzzle", () => {
  it.each([3, 4, 5, 6, 7, 8])(
    "digitCount=%i: 최소 힌트만으로 정답이 유일하고, 어느 힌트 하나라도 빼면 답이 여러 개가 된다",
    (digitCount) => {
      const { answer, hints, minimumRequired } = generatePuzzle(digitCount, 1);
      const required = hints.slice(0, minimumRequired);

      const r = solve(digitCount, required, 2);
      expect(r.exhausted).toBe(false);
      expect(r.solutions).toEqual([answer]);

      for (let i = 0; i < required.length; i++) {
        const without = required.filter((_, j) => j !== i);
        expect(isUnique(digitCount, without)).toBe(false);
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
    expect(Date.now() - start).toBeLessThan(4000);
  }, 10_000);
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
