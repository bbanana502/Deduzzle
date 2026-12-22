import { describe, expect, it } from "vitest";
import { MAX_FREE_NOTES, parseBoard } from "./board";

const valid = (n = 3) => ({
  guess: [1, null, 9].slice(0, n),
  selected: 1,
  pencil: Array.from({ length: n }, () => Array(10).fill(false)),
  cellText: ["a", "b", "c"].slice(0, n),
  freeNotes: "메모",
  checkedHints: [0, 2],
  elapsedMs: 12345,
});

describe("parseBoard", () => {
  it("올바른 보드는 그대로 통과", () => {
    expect(parseBoard(valid(), 3)).toEqual(valid());
  });

  it("자릿수가 다르면 거절", () => {
    expect(parseBoard(valid(), 4)).toBeNull();
  });

  it("칸에 0~9가 아닌 값이 있으면 거절", () => {
    expect(parseBoard({ ...valid(), guess: [1, 10, 2] }, 3)).toBeNull();
    expect(parseBoard({ ...valid(), guess: [1, "2", 2] }, 3)).toBeNull();
  });

  it("연필 메모 줄이 10칸이 아니면 거절", () => {
    expect(parseBoard({ ...valid(), pencil: [[true], [], []] }, 3)).toBeNull();
  });

  it("긴 메모·칸 이름은 자르고, 선택 칸·시간은 범위 안으로", () => {
    const b = parseBoard(
      { ...valid(), freeNotes: "x".repeat(MAX_FREE_NOTES + 50), cellText: ["abcdefghij", "", ""], selected: 99, elapsedMs: -5, checkedHints: [1, 1, 2] },
      3
    )!;
    expect(b.freeNotes).toHaveLength(MAX_FREE_NOTES);
    expect(b.cellText[0]).toBe("abcdef");
    expect(b.selected).toBe(2);
    expect(b.elapsedMs).toBe(0);
    expect(b.checkedHints).toEqual([1, 2]);
  });

  it("객체가 아니면 거절", () => {
    expect(parseBoard(null, 3)).toBeNull();
    expect(parseBoard("board", 3)).toBeNull();
  });
});
