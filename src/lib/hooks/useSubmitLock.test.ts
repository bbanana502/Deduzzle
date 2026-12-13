// @vitest-environment node
import { describe, expect, it, vi } from "vitest";

// React 없이 잠금 로직만 확인하기 위해 훅을 흉내 낸다 (useRef/useState/useCallback을 단순 구현)
vi.mock("react", () => ({
  useRef: <T,>(v: T) => ({ current: v }),
  useState: <T,>(v: T) => [v, () => {}],
  useCallback: <T,>(fn: T) => fn,
}));

const { useSubmitLock } = await import("./useSubmitLock");

describe("useSubmitLock", () => {
  it("처리 중에 다시 눌러도 작업은 한 번만 실행된다", async () => {
    const { run } = useSubmitLock();
    const task = vi.fn(() => new Promise((r) => setTimeout(() => r("ok"), 10)));
    const [a, b, c] = await Promise.all([run(task), run(task), run(task)]);
    expect(task).toHaveBeenCalledTimes(1);
    expect([a, b, c]).toEqual(["ok", undefined, undefined]);
  });

  it("끝나면(실패해도) 다시 누를 수 있다", async () => {
    const { run } = useSubmitLock();
    await run(() => Promise.reject(new Error("x"))).catch(() => {});
    const task = vi.fn(async () => 1);
    expect(await run(task)).toBe(1);
  });
});
