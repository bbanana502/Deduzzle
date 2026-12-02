import { describe, expect, it } from "vitest";
import { askResultText, evaluateAsk, normalizeAsk, parseAsk, randomAsk, slotOptions } from "./ask";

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

describe("선택 상자 값 제한", () => {
  it("같은 자리를 두 번 고를 수 없고, 항상 참인 값은 목록에 없다", () => {
    expect(slotOptions({ t: "gtPos", a: 1, b: 2 }, { key: "b", kind: "pos", min: 0, max: 0 }, 5)).toEqual([0, 2, 3, 4]);
    expect(slotOptions({ t: "gtNum", a: 0, n: 3 }, { key: "n", kind: "num", min: 0, max: 8 }, 5)[0]).toBe(1);
    expect(normalizeAsk({ t: "gtNum", a: 0, n: 0 }, 5)).toEqual({ t: "gtNum", a: 0, n: 1 });
    expect(parseAsk({ t: "sumGe", a: 0, b: 2, n: 1 }, 5)).toBeNull();
  });
});

describe("배수 · 사이 · 같음 · 범위 질문", () => {
  // 정답 1 0 0 7 3 1 (= 100731 = 3 × 33577)
  it("판정과 문장", () => {
    expect(evaluateAsk({ t: "multiple", m: 3 }, answer)).toBe(true);
    expect(askResultText({ t: "multiple", m: 11 }, false, 6)).toBe("이 숫자 전체는 11의 배수가 아니다.");
    expect(evaluateAsk({ t: "between", a: 4, b: 0, c: 3 }, answer)).toBe(true);
    expect(askResultText({ t: "between", a: 4, b: 0, c: 3 }, true, 6)).toBe("십의 자리 숫자는 십만의 자리 숫자보다 크고 백의 자리 숫자보다 작다.");
    expect(evaluateAsk({ t: "equal", a: 1, b: 2 }, answer)).toBe(true);
    expect(evaluateAsk({ t: "range", a: 3, n: 5, m: 8 }, answer)).toBe(true);
    expect(askResultText({ t: "range", a: 3, n: 0, m: 4 }, false, 6)).toBe("백의 자리 숫자는 0 이상 4 이하가 아니다.");
  });
  it("세 자리는 서로 달라야 하고, 범위는 끝값 ≥ 시작값이며 항상 참인 전 범위는 안 된다", () => {
    expect(slotOptions({ t: "between", a: 0, b: 1, c: 2 }, { key: "c", kind: "pos", min: 0, max: 0 }, 5)).toEqual([2, 3, 4]);
    expect(parseAsk({ t: "between", a: 0, b: 0, c: 2 }, 5)).toBeNull();
    expect(parseAsk({ t: "range", a: 1, n: 6, m: 3 }, 5)).toBeNull();
    expect(parseAsk({ t: "range", a: 1, n: 0, m: 9 }, 5)).toBeNull();
    expect(parseAsk({ t: "range", a: 0, n: 1, m: 9 }, 5)).toBeNull();
    expect(parseAsk({ t: "multiple", m: 10 }, 5)).toBeNull();
  });
});
