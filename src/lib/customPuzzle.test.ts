import { describe, expect, it } from "vitest";
import { parseSecret, validateCustom } from "./customPuzzle";

describe("문제 만들기 입력", () => {
  it("비밀 숫자", () => {
    expect(parseSecret("7044")).toEqual({ digits: [7, 0, 4, 4] });
    expect(parseSecret("12")).toHaveProperty("error");
    expect(parseSecret("0123")).toHaveProperty("error");
    expect(parseSecret("12a4")).toHaveProperty("error");
    expect(parseSecret("123456789")).toHaveProperty("error");
  });
  it("제목·한마디", () => {
    expect(validateCustom({ title: "  " })).toMatch(/제목/);
    expect(validateCustom({ title: "내 생일 맞혀 봐" })).toBeNull();
    expect(validateCustom({ title: "a", message: "가".repeat(201) })).toMatch(/200자/);
  });
});
