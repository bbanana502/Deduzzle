import "server-only";
import type { VariantEngine, VariantKind } from "./common";
import { colorsEngine } from "./colors";
import { arithEngine } from "./arith";
import { logicEngine } from "./logic";
import { wordEngine } from "./word";

// 서버 전용: 정답을 만드는 엔진 (화면 코드에는 넣지 않는다)
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const ENGINES: Record<VariantKind, VariantEngine<any, any, any>> = {
  colors: colorsEngine,
  arith: arithEngine,
  logic: logicEngine,
  word: wordEngine,
};
export { colorsEngine, arithEngine, logicEngine, wordEngine };
