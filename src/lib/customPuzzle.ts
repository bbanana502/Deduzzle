/** 문제 만들기 입력 규칙 (화면과 서버가 같이 쓴다) */
export const CUSTOM_TITLE_MAX = 40;
export const CUSTOM_MESSAGE_MAX = 200;

/** 비밀 숫자: 3~8자리, 맨 앞자리는 0이 아님 */
export function parseSecret(raw: string): { digits: number[] } | { error: string } {
  const s = raw.replace(/\s+/g, "");
  if (!/^\d+$/.test(s)) return { error: "숫자만 적어 주세요." };
  if (s.length < 3 || s.length > 8) return { error: "3~8자리로 정해 주세요." };
  if (s[0] === "0") return { error: "맨 앞자리는 0이 될 수 없어요." };
  return { digits: [...s].map(Number) };
}

export function validateCustom(input: { title: string; message?: string }): string | null {
  const title = input.title.trim();
  if (!title) return "문제 제목을 적어 주세요.";
  if (title.length > CUSTOM_TITLE_MAX) return `제목은 ${CUSTOM_TITLE_MAX}자까지예요.`;
  if ((input.message ?? "").trim().length > CUSTOM_MESSAGE_MAX) return `한마디는 ${CUSTOM_MESSAGE_MAX}자까지예요.`;
  return null;
}
