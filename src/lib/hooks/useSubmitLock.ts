"use client";

import { useCallback, useRef, useState } from "react";

/**
 * 버튼을 빠르게 여러 번 눌러도 요청이 한 번만 나가게 잠근다.
 * useState만 쓰면 다시 그려지기 전(같은 프레임)의 두 번째 클릭은 막지 못하므로
 * ref로 즉시 잠그고, 화면 표시(버튼 비활성화·"처리 중")용으로 pending을 따로 둔다.
 *
 * const { pending, run } = useSubmitLock();
 * <button disabled={pending} onClick={() => run(async () => { ... })}>
 */
export function useSubmitLock() {
  const locked = useRef(false);
  const [pending, setPending] = useState(false);

  const run = useCallback(async <T,>(task: () => Promise<T>): Promise<T | undefined> => {
    if (locked.current) return undefined;
    locked.current = true;
    setPending(true);
    try {
      return await task();
    } finally {
      locked.current = false;
      setPending(false);
    }
  }, []);

  return { pending, run };
}
