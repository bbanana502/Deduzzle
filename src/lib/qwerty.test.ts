import { describe, expect, it } from "vitest";
import { toQwerty } from "./qwerty";

describe("한글 → 영문 자판", () => {
  it("완성형·낱자·겹받침·영문 섞임", () => {
    expect(toQwerty("한글")).toBe("gksrmf");
    expect(toQwerty("ㅁㅇ")).toBe("ad");
    expect(toQwerty("닭")).toBe("ekfr");
    expect(toQwerty("왜")).toBe("dho");
    expect(toQwerty("abc12!")).toBe("abc12!");
    expect(toQwerty("ㅃa")).toBe("Qa");
  });
});
