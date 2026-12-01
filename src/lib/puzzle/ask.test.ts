import { describe, expect, it } from "vitest";
import { askResultText, evaluateAsk, parseAsk, randomAsk } from "./ask";

const answer = [1, 0, 0, 7, 3, 1];

describe("조건 질문 힌트", () => {
  it("빈칸 값으로 참/거짓을 판정하고 문장으로 만든다", () => {
    expect(evaluateAsk({ t: "gtNum", a: 3, n: 5 }, answer)).toBe(true);
    expect(askResultText({ t: "gtNum", a: 3, n: 5 }, true, 6)).toBe("백의 자리 숫자는 5보다 크다.");
    expect(evaluateAsk({ t: "gtPos", a: 0, b: 4 }, answer)).toBe(false);
    expect(askResultText({ t: "gtPos", a: 0, b: 4 }, false, 6)).toBe("십만의 자리 숫자는 십의 자리 숫자보다 크지 않다.");
    expect(evaluateAsk({ t: "sumGe", a: 3, b: 4, n: 10 }, answer)).toBe(true);
    expect(evaluateAsk({ t: "diffEq", a: 3, b: 4, n: 4 }, answer)).toBe(true);
    expect(askResultText({ t: "diffEq", a: 0, b: 1, n: 2 }, false, 6)).toBe("십만의 자리와 만의 자리 숫자의 차이는 2가 아니다.");
    expect(evaluateAsk({ t: "has", n: 9 }, answer)).toBe(false);
    expect(askResultText({ t: "has", n: 9 }, false, 6)).toBe("숫자 9는 어느 자리에도 없다.");
  });

  it("잘못된 입력은 거른다", () => {
    expect(parseAsk({ t: "gtPos", a: 1, b: 1 }, 6)).toBeNull();
    expect(parseAsk({ t: "gtNum", a: 6, n: 3 }, 6)).toBeNull();
    expect(parseAsk({ t: "nope" }, 6)).toBeNull();
    expect(parseAsk({ t: "sumGe", a: 0, b: 2, n: 9, extra: 1 }, 6)).toEqual({ t: "sumGe", a: 0, b: 2, n: 9 });
  });

  it("무작위 질문은 항상 검증을 통과한다", () => {
    for (let i = 0; i < 300; i++) {
      const n = 3 + (i % 6);
      expect(parseAsk(randomAsk(n), n)).not.toBeNull();
    }
  });
});
