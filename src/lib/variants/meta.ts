// 퍼즐 종류 소개·설정·안내 (화면과 서버가 같이 쓴다. 엔진 코드는 들어 있지 않다)
import type { VariantKind, VariantLevel } from "./common";

export type GuideStep = { title: string; body: string; example?: string[] };
export type KindMeta = {
  kind: VariantKind | "number";
  title: string;
  short: string;
  icon: "game" | "calculator" | "palette" | "table" | "letter";
  levels: Record<VariantLevel, string>;
  /** 기준 시간(초): 이보다 빨리 풀면 시간 점수가 1보다 크다 */
  par: Record<VariantLevel, number>;
  guide: GuideStep[];
};

export const LEVEL_NAME: Record<VariantLevel, string> = { easy: "쉬움", normal: "보통", hard: "어려움" };

export const KIND_META: Record<VariantKind, KindMeta> = {
  arith: {
    kind: "arith",
    title: "기호 연산",
    short: "글자마다 숨은 숫자를 식 힌트로 찾아요",
    icon: "calculator",
    levels: { easy: "글자 3개", normal: "글자 4개", hard: "글자 5개" },
    par: { easy: 90, normal: 180, hard: 300 },
    guide: [
      { title: "글자 = 숫자", body: "가·나·다… 글자마다 0~9 중 서로 다른 숫자가 하나씩 숨어 있어요.", example: ["가 = ?", "나 = ?", "다 = ?"] },
      { title: "식으로 추리", body: "‘가 + 나 = 9’, ‘가 × 다 = 12’, ‘나 > 다’ 같은 식 힌트를 맞춰 가며 숫자를 좁혀요.", example: ["가 + 나 = 9", "가 × 다 = 12", "나 > 다"] },
      { title: "답 제출", body: "모든 글자의 숫자를 정해서 제출해요. 틀리면 점수가 조금 깎이고, 정답에 가까울수록 덜 깎여요.", example: ["빨리 풀수록 점수가 높아요", "포기하면 점수 없이 정답을 보여줘요"] },
    ],
  },
  colors: {
    kind: "colors",
    title: "색 순서",
    short: "구슬이 놓인 순서를 문장 힌트로 맞혀요",
    icon: "palette",
    levels: { easy: "구슬 4개 · 색 5가지", normal: "구슬 5개 · 색 6가지", hard: "구슬 6개 · 색 8가지" },
    par: { easy: 60, normal: 120, hard: 200 },
    guide: [
      { title: "한 줄의 구슬", body: "서로 다른 색 구슬이 한 줄로 놓여 있어요. 쓰지 않은 색도 있을 수 있어요.", example: ["1번째 · 2번째 · 3번째 · 4번째", "왼쪽이 1번째예요"] },
      { title: "위치 힌트", body: "‘빨강은 파랑보다 왼쪽’, ‘초록과 노랑은 붙어 있다’, ‘보라는 없다’ 같은 힌트로 순서를 추리해요.", example: ["빨강은 파랑보다 왼쪽에 있다", "초록과 노랑은 붙어 있다"] },
      { title: "칸에 놓기", body: "아래 색을 눌러 왼쪽 칸부터 채우고, 놓은 구슬을 누르면 빠져요. 다 채우면 제출!", example: ["다 쓴 힌트는 눌러서 지워 두세요", "틀려도 정답에 가까우면 덜 깎여요"] },
    ],
  },
  logic: {
    kind: "logic",
    title: "논리 표",
    short: "누가 무엇을 하는지 문장 힌트로 표를 채워요",
    icon: "table",
    levels: { easy: "3명 · 특징 2가지", normal: "4명 · 특징 3가지", hard: "4명 · 특징 4가지" },
    par: { easy: 180, normal: 360, hard: 600 },
    guide: [
      { title: "상황과 사람", body: "골목 집, 아파트, 교실, 회사, 동아리… 상황마다 사람이 한 명씩 있어요. 매번 상황과 특징이 바뀌어요.", example: ["골목 집 · 1번 집 ~ 4번 집 (왼쪽부터)", "아파트 · 1층 ~ 4층 (1층이 맨 아래)", "회사 · 기획팀, 개발팀, 디자인팀…"] },
      { title: "특징은 한 명에 하나", body: "음료·신발·나라·나이·성별 같은 특징이 사람마다 하나씩 있어요. 성별처럼 겹치는 특징은 인원 수를 알려 줘요.", example: ["음료: 커피, 녹차, 우유, 주스 (한 명에 하나씩)", "성별: 남자 2 · 여자 2 (인원 수 공개)"] },
      { title: "문장 힌트로 표 채우기", body: "‘커피를 마시는 사람은 구두를 신었다’, ‘2번 집 사람은 한국 사람이 아니다’ 같은 힌트로 표를 다 채우면 제출해요. 쓴 힌트는 눌러서 지워 두면 편해요.", example: ["커피를 마시는 사람은 구두를 신었다", "한국 사람은 1번 집 사람의 바로 왼쪽 집에 산다"] },
    ],
  },
  word: {
    kind: "word",
    title: "한글 단어",
    short: "첫소리·모음·받침 힌트로 숨은 낱말을 맞혀요",
    icon: "letter",
    levels: { easy: "2글자 · 주제 공개", normal: "2글자", hard: "3글자" },
    par: { easy: 60, normal: 120, hard: 180 },
    guide: [
      { title: "숨은 낱말", body: "흔히 쓰는 낱말 하나가 숨어 있어요. 쉬움에서는 주제(음식·동물…)도 알려 줘요.", example: ["주제: 동물 · 한글 2글자", "□ □"] },
      { title: "자모 힌트", body: "‘첫 번째 글자의 첫소리는 ㄱ’, ‘모음 ㅗ가 들어 있다’, ‘받침이 있는 글자는 1개’ 같은 힌트로 글자를 조립해요.", example: ["첫 번째 글자의 첫소리는 ㄱ", "두 번째 글자에는 받침이 없다"] },
      { title: "낱말 제출", body: "힌트에는 다 맞지만 정답이 아닌 낱말이면 감점 없이 알려 줘요. 더 흔한 낱말을 떠올려 보세요.", example: ["힌트에 안 맞는 낱말 → 점수가 조금 깎여요", "힌트에는 맞지만 다른 낱말 → 감점 없음"] },
    ],
  },
};

export const NUMBER_META = {
  title: "숫자 추리",
  short: "자리마다 숨은 숫자를 힌트로 맞혀요 (기본)",
};

/** 점수: 기본 점수 × 시간 계수 × 오답 감점 (숫자 추리와 같은 방식) */
export const LEVEL_BASE: Record<VariantLevel, number> = { easy: 100, normal: 200, hard: 300 };
export function variantScore(kind: VariantKind, level: VariantLevel, timeMs: number, wrongs: number[]) {
  const par = KIND_META[kind].par[level] * 1000;
  const time = 0.5 + par / (par + Math.max(0, timeMs));
  const wrong = wrongs.reduce((f, c) => f * (1 - (0.04 + 0.06 * (1 - Math.min(1, Math.max(0, c))))), 1);
  return Math.round(LEVEL_BASE[level] * time * wrong * 100) / 100;
}
