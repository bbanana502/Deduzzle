import "server-only";
import { arithEngine, colorsEngine, logicEngine, wordEngine } from "@/lib/variants";
import { COLORS_SIZE } from "@/lib/variants/colors";
import { ARITH_SIZE } from "@/lib/variants/arith";
import { LOGIC_SIZE } from "@/lib/variants/logic";
import type { VariantKind, VariantLevel } from "@/lib/variants/common";
import { isLevel } from "./variantGames";

type Built = { puzzle: { hints: string[] }; secret: unknown; level: VariantLevel; size: number };

/**
 * 문제 만들기(새 퍼즐 종류): 출제자가 정한 답으로 힌트를 만든다.
 * - colors: { level, order: number[] }
 * - arith: { values: number[] }
 * - logic: { level, theme, cats: string[], labels: string[][], grid: number[][] }
 * - word: { word }
 */
export function buildCustomVariant(kind: VariantKind, a: Record<string, unknown>): Built | { error: string } {
  try {
    switch (kind) {
      case "colors": {
        const level = isLevel(a.level) ? a.level : "normal";
        const { slots, colors } = COLORS_SIZE[level];
        const order = Array.isArray(a.order) ? a.order.map(Number) : [];
        if (order.length !== slots || new Set(order).size !== slots || order.some((c) => !Number.isInteger(c) || c < 0 || c >= colors)) return { error: `서로 다른 색 ${slots}개를 모두 놓아 주세요.` };
        const r = colorsEngine.fromAnswer(level, order);
        return { ...r, level, size: slots };
      }
      case "arith": {
        const values = Array.isArray(a.values) ? a.values.map(Number) : [];
        const n = values.length;
        const level = (Object.entries(ARITH_SIZE).find(([, v]) => v === n)?.[0] ?? null) as VariantLevel | null;
        if (!level || new Set(values).size !== n || values.some((v) => !Number.isInteger(v) || v < 0 || v > 9)) return { error: "글자마다 서로 다른 숫자(0~9)를 정해 주세요." };
        const r = arithEngine.fromAnswer(values);
        return { ...r, level, size: n };
      }
      case "logic": {
        const level = isLevel(a.level) ? a.level : "normal";
        const { n, m } = LOGIC_SIZE[level];
        const cats = Array.isArray(a.cats) ? a.cats.map(String) : [];
        const grid = Array.isArray(a.grid) ? (a.grid as unknown[]).map((row) => (Array.isArray(row) ? row.map(Number) : [])) : [];
        const labels = Array.isArray(a.labels) ? (a.labels as unknown[]).map((row) => (Array.isArray(row) ? row.map(String) : [])) : undefined;
        if (cats.length !== m || new Set(cats).size !== m || grid.length !== m || grid.some((row) => row.length !== n)) return { error: "특징과 정답 표를 모두 채워 주세요." };
        const r = logicEngine.fromAnswer(level, String(a.theme ?? ""), cats, grid, labels);
        return { ...r, level, size: n };
      }
      case "word": {
        const r = wordEngine.fromAnswer(String(a.word ?? ""));
        const len = r.puzzle.length;
        return { ...r, level: len === 2 ? "normal" : "hard", size: len };
      }
    }
  } catch (e) {
    return { error: e instanceof Error ? e.message : "문제를 만들지 못했어요." };
  }
}
