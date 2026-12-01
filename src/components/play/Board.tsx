"use client";

import { useGameStore } from "@/store/gameStore";

const PLACE = ["일", "십", "백", "천", "만", "십만", "백만", "천만"];
/** 칸 안 연필 메모 배치: 스도쿠처럼 1~9를 3×3으로, 0은 맨 아래 가운데 */
const PENCIL_LAYOUT: (number | null)[] = [1, 2, 3, 4, 5, 6, 7, 8, 9, null, 0, null];

/**
 * 스도쿠판처럼 칸을 붙인 큰 보드. 바깥은 진한 테두리, 칸 사이는 얇은 선.
 * 빈 칸에는 연필 메모(후보 숫자)가 3×4로 보인다.
 */
export function Board() {
  const digitCount = useGameStore((s) => s.digitCount);
  const guess = useGameStore((s) => s.guess);
  const selected = useGameStore((s) => s.selected);
  const pencil = useGameStore((s) => s.pencil);
  const pencilMode = useGameStore((s) => s.pencilMode);
  const select = useGameStore((s) => s.select);
  const cellText = useGameStore((s) => s.cellText);
  const textMode = useGameStore((s) => s.textMode);

  return (
    <div className="mx-auto w-full" style={{ maxWidth: `${digitCount * 136}px`, containerType: "inline-size" }}>
      {/* 자리 이름 (열 머리) */}
      <div className="mb-2 grid" style={{ gridTemplateColumns: `repeat(${digitCount}, minmax(0, 1fr))` }}>
        {guess.map((_, pos) => (
          <span
            key={pos}
            className={`text-center text-xs font-semibold sm:text-sm ${
              pos === selected ? "text-sage-600 dark:text-sage-300" : "text-ink-400"
            }`}
          >
            {PLACE[digitCount - 1 - pos]}
          </span>
        ))}
      </div>

      <div
        className="grid overflow-hidden rounded-xl border-[3px] border-ink-700 bg-ink-700 dark:border-ink-400 dark:bg-ink-500"
        style={{ gridTemplateColumns: `repeat(${digitCount}, minmax(0, 1fr))`, gap: "1px" }}
        role="group"
        aria-label="정답 입력 칸"
      >
        {guess.map((value, pos) => {
          const isSelected = pos === selected;
          const marks = pencil[pos] ?? [];
          return (
            <button
              key={pos}
              type="button"
              onClick={() => select(pos)}
              aria-label={`${PLACE[digitCount - 1 - pos]}의 자리${value !== null ? `, ${value}` : ", 비어 있음"}`}
              aria-pressed={isSelected}
              className={`relative flex aspect-square items-center justify-center transition-colors ${
                isSelected
                  ? textMode
                    ? "bg-clay-100 dark:bg-clay-900/60"
                    : pencilMode
                    ? "bg-mustard-100 dark:bg-mustard-900/60"
                    : "bg-mist-200 dark:bg-mist-900"
                  : "bg-paper hover:bg-ink-50 dark:bg-ink-900 dark:hover:bg-ink-800"
              }`}
            >
              {cellText[pos] && (
                // 문자 메모(a, b, c…)는 칸 왼쪽 아래 모서리(연필 메모가 비는 자리)에 이름표로
                <span
                  className="absolute bottom-[5%] left-[6%] z-10 rounded-md bg-clay-500 px-[0.35em] font-mono font-bold italic leading-tight text-white shadow-sm dark:bg-clay-600"
                  style={{ fontSize: `max(11px, calc(100cqw / ${digitCount} * 0.16))` }}
                >
                  {cellText[pos]}
                </span>
              )}
              {value !== null ? (
                <span
                  className="font-light leading-none text-sage-700 dark:text-sage-200"
                  style={{ fontSize: `calc(100cqw / ${digitCount} * 0.56)` }}
                >
                  {value}
                </span>
              ) : (
                <span className="grid h-full w-full grid-cols-3 grid-rows-4 place-items-center p-[8%]">
                  {PENCIL_LAYOUT.map((d, k) => (
                    <span
                      key={k}
                      className={`leading-none ${
                        d !== null && marks[d]
                          ? "font-semibold text-ink-500 dark:text-ink-300"
                          : "text-transparent"
                      }`}
                      style={{ fontSize: `max(9px, calc(100cqw / ${digitCount} * 0.17))` }}
                    >
                      {d ?? ""}
                    </span>
                  ))}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
