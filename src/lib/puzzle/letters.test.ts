import { it, expect } from "vitest";
import { withLetters } from "./letters";

it("힌트의 자리 이름 뒤에 칸 이름(a, b…)을 붙인다", () => {
  expect(withLetters("만의 자리 숫자가 십의 자리 숫자보다 크다.", 5)).toBe("만의 자리(a) 숫자가 십의 자리(d) 숫자보다 크다.");
  expect(withLetters("십만의 자리와 일의 자리", 6)).toBe("십만의 자리(a)와 일의 자리(f)");
  expect(withLetters("모든 자리 숫자의 합은 9이다.", 4)).toBe("모든 자리 숫자의 합은 9이다.");
});
