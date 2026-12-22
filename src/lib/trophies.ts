import type { GameRecord } from "./account";
import type { IconName } from "@/components/icons/Icon";

export type Trophy = {
  id: string;
  icon: IconName;
  name: string;
  desc: string;
  earned: boolean;
  /** 아직이면 진행도 (0~1)와 문구 */
  progress?: { value: number; text: string };
};

/** 프로필 트로피: 다 푼 판 기록으로 계산한다 */
export function computeTrophies(records: GameRecord[], streak: number): Trophy[] {
  const won = records.filter((g) => g.status === "won" && g.score !== null);
  const count = (n: number) => ({ value: Math.min(1, won.length / n), text: `${Math.min(won.length, n)}/${n}판` });
  const any = (pred: (g: GameRecord) => boolean) => won.some(pred);
  const maxDigits = won.reduce((m, g) => Math.max(m, g.digit_count), 0);
  const best = won.reduce((m, g) => Math.max(m, g.score ?? 0), 0);

  return [
    { id: "first", icon: "sprout", name: "첫 풀이", desc: "퍼즐을 처음으로 풀었어요", earned: won.length >= 1, progress: count(1) },
    { id: "ten", icon: "layers", name: "열 판", desc: "퍼즐 10판 풀기", earned: won.length >= 10, progress: count(10) },
    { id: "fifty", icon: "medal", name: "단골", desc: "퍼즐 50판 풀기", earned: won.length >= 50, progress: count(50) },
    { id: "oneshot", icon: "target", name: "한 번에 정답", desc: "틀리지 않고 첫 제출에 맞히기", earned: any((g) => g.attempts === 1) },
    { id: "nohint", icon: "bulb", name: "힌트 없이", desc: "추가 힌트 없이 '힌트 적음'으로 풀기", earned: any((g) => g.extra_hints === 0 && g.hint_level === "few") },
    { id: "speed", icon: "bolt", name: "번개", desc: "자릿수 × 30초 안에 풀기", earned: any((g) => (g.time_ms ?? Infinity) <= g.digit_count * 30_000) },
    {
      id: "big",
      icon: "mountain",
      name: "큰 숫자",
      desc: "7자리 이상 풀기",
      earned: maxDigits >= 7,
      progress: { value: Math.min(1, maxDigits / 7), text: maxDigits ? `최고 ${maxDigits}자리` : "아직 없음" },
    },
    { id: "score500", icon: "gem", name: "500점", desc: "한 판에 500점 넘기기", earned: best >= 500, progress: { value: Math.min(1, best / 500), text: `최고 ${Math.round(best)}점` } },
    { id: "streak3", icon: "flame", name: "3일 연속", desc: "3일 연속으로 풀기", earned: streak >= 3, progress: { value: Math.min(1, streak / 3), text: `지금 ${streak}일째` } },
  ];
}
