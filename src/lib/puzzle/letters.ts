const PLACE = ["일", "십", "백", "천", "만", "십만", "백만", "천만"];

/** 힌트 속 "만의 자리" 뒤에 칸 이름을 붙인다 → "만의 자리(a)". 메모에서 a, b로 식을 세우기 쉽게 */
export function withLetters(text: string, digitCount: number): string {
  return text.replace(/(십만|백만|천만|만|천|백|십|일)의 자리/g, (m, place: string) => {
    const pos = digitCount - 1 - PLACE.indexOf(place);
    return pos >= 0 && pos < digitCount ? `${m}(${"abcdefgh"[pos]})` : m;
  });
}
