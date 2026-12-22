import { describe, expect, it } from "vitest";
import { colorsEngine } from "./colors";
import { arithEngine } from "./arith";
import { logicEngine } from "./logic";
import { wordEngine } from "./word";
import { VARIANT_LEVELS } from "./common";

describe("새 퍼즐 엔진", () => {
  for (const level of VARIANT_LEVELS) {
    it(`색 순서 ${level}`, () => {
      const t = Date.now();
      const { puzzle, secret } = colorsEngine.generate(level);
      expect(puzzle.hints.length).toBeGreaterThan(0);
      expect(colorsEngine.check(puzzle, secret, secret.order).correct).toBe(true);
      console.log("colors", level, puzzle.hints.length, Date.now() - t, "ms\n " + puzzle.hints.join("\n "));
    });
    it(`연산 ${level}`, () => {
      const t = Date.now();
      const { puzzle, secret } = arithEngine.generate(level);
      expect(arithEngine.check(puzzle, secret, secret.values).correct).toBe(true);
      console.log("arith", level, secret.values, Date.now() - t, "ms\n " + puzzle.hints.join("\n "));
    });
    it(`논리 표 ${level}`, () => {
      const t = Date.now();
      const { puzzle, secret } = logicEngine.generate(level);
      expect(logicEngine.check(puzzle, secret, secret.grid).correct).toBe(true);
      console.log("logic", level, puzzle.theme.title, puzzle.categories.map((c) => c.name), Date.now() - t, "ms\n " + puzzle.hints.join("\n "));
    }, 20000);
    it(`한글 단어 ${level}`, () => {
      const t = Date.now();
      const { puzzle, secret } = wordEngine.generate(level);
      expect(wordEngine.check(puzzle, secret, secret.word).correct).toBe(true);
      console.log("word", level, secret.word, puzzle.topic, Date.now() - t, "ms\n " + puzzle.hints.join("\n "));
    });
  }
  it("만든 문제 (정답을 정해 둠)", () => {
    expect(arithEngine.fromAnswer([3, 8, 1, 6]).secret.values).toEqual([3, 8, 1, 6]);
    expect(wordEngine.fromAnswer("고양이").secret.word).toBe("고양이");
    expect(wordEngine.check({ length: 2, topic: null, hints: [] }, { word: "사과", specs: [] }, "abc").retry).toBeTruthy();
  });
});
