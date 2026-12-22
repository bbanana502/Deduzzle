import { describe, expect, it } from "vitest";
import { normalizeUsername, suggestUsername, usernameKey, validateUsername } from "./account";

describe("계정 이름 규칙", () => {
  it("띄어쓰기는 단어 사이 한 칸까지", () => {
    expect(validateUsername("김 태후")).toBeNull();
    expect(normalizeUsername("  김   태후 ")).toBe("김 태후");
    expect(validateUsername("김   태후")).toBeNull(); // 정리하면 한 칸
  });
  it("2~12자 (띄어쓰기 포함)", () => {
    expect(validateUsername("a")).toMatch(/2자 이상/);
    expect(validateUsername("가".repeat(12))).toBeNull();
    expect(validateUsername("가".repeat(13))).toMatch(/12자까지/);
  });
  it("쓸 수 없는 글자", () => {
    expect(validateUsername("hi!")).toMatch(/쓸 수 있어요/);
    expect(validateUsername("😀😀")).toMatch(/쓸 수 있어요/);
  });
  it("중복 판단은 대소문자·띄어쓰기 무시", () => {
    expect(usernameKey("Ban Ana")).toBe(usernameKey("banana"));
    expect(usernameKey("김 태후")).toBe(usernameKey("김태후"));
  });
  it("Google 이름에서 후보 만들기", () => {
    expect(suggestUsername("Kim Tae-hu!")).toBe("Kim Taehu");
    expect(suggestUsername("가")).toBe("");
  });
});
