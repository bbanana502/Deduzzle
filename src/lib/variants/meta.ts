// 퍼즐 종류 소개·설정·안내 (화면과 서버가 같이 쓴다. 엔진 코드는 들어 있지 않다)
import type { VariantKind, VariantLevel } from "./common";

/** 온보딩 한 단계: 제목 + 한 줄 설명 (설명은 그림이 대신한다, components/guide/GuideScenes) */
export type GuideStep = { title: string; caption: string };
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
      { title: "글자 = 숫자", caption: "가·나·다마다 0~9 중 서로 다른 숫자가 숨어 있어요." },
      { title: "식으로 추리", caption: "식 힌트로 숫자를 좁혀요. 다 쓴 힌트는 눌러서 지워요." },
      { title: "답 제출", caption: "모든 글자를 채우고 제출! 빨리 풀수록 점수가 높아요." },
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
      { title: "한 줄의 구슬", caption: "서로 다른 색 구슬이 한 줄로 놓여 있어요." },
      { title: "위치 힌트", caption: "‘~보다 왼쪽’, ‘붙어 있다’ 같은 힌트로 순서를 찾아요." },
      { title: "칸에 놓기", caption: "색을 눌러 왼쪽 칸부터 채우고 제출해요." },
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
      { title: "상황과 사람", caption: "집·아파트·교실·회사… 자리마다 사람이 한 명씩 있어요." },
      { title: "특징은 한 명에 하나", caption: "음료·신발·나라 같은 특징이 사람마다 하나씩 있어요." },
      { title: "힌트로 표 채우기", caption: "문장 힌트로 표를 다 채우면 제출해요." },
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
      { title: "숨은 낱말", caption: "흔히 쓰는 낱말 하나가 숨어 있어요." },
      { title: "자모 힌트", caption: "첫소리·모음·받침 힌트로 글자를 조립해요." },
      { title: "낱말 제출", caption: "낱말을 적어 제출해요." },
    ],
  },
};

export const NUMBER_META = {
  title: "숫자 추리",
  short: "자리마다 숨은 숫자를 힌트로 맞혀요 (기본)",
  guide: [
    { title: "힌트 읽기", caption: "모든 힌트는 참이에요. 다 쓴 힌트는 눌러서 지워요." },
    { title: "메모로 좁히기", caption: "칸에 후보 숫자를 적고, a·b로 식을 세워요." },
    { title: "정답 제출", caption: "칸을 다 채우고 제출해요. 틀리면 점수가 조금 깎여요." },
  ] as GuideStep[],
};

/** 점수: 기본 점수 × 시간 계수 × 오답 감점 (숫자 추리와 같은 방식) */
export const LEVEL_BASE: Record<VariantLevel, number> = { easy: 100, normal: 200, hard: 300 };
export function variantScore(kind: VariantKind, level: VariantLevel, timeMs: number, wrongs: number[]) {
  const par = KIND_META[kind].par[level] * 1000;
  const time = 0.5 + par / (par + Math.max(0, timeMs));
  const wrong = wrongs.reduce((f, c) => f * (1 - (0.04 + 0.06 * (1 - Math.min(1, Math.max(0, c))))), 1);
  return Math.round(LEVEL_BASE[level] * time * wrong * 100) / 100;
}
