import "server-only";
import { guestName } from "@/lib/guestName";
import type { createAdminClient } from "@/lib/supabase/admin";
import { VARIANT_KINDS, VARIANT_LEVELS, type VariantKind, type VariantLevel } from "@/lib/variants/common";

type Admin = ReturnType<typeof createAdminClient>;
export type VariantRow = {
  id: string;
  user_id: string;
  nickname: string;
  kind: VariantKind;
  level: VariantLevel;
  puzzle: unknown;
  secret: unknown;
  status: "playing" | "won" | "abandoned";
  wrongs: number[];
  score: number | null;
  custom_id: string | null;
  created_at: string;
  finished_at: string | null;
};
export const VARIANT_COLS = "id, user_id, nickname, kind, level, puzzle, secret, status, wrongs, score, custom_id, created_at, finished_at";

export const isKind = (k: unknown): k is VariantKind => typeof k === "string" && (VARIANT_KINDS as string[]).includes(k);
export const isLevel = (l: unknown): l is VariantLevel => typeof l === "string" && (VARIANT_LEVELS as string[]).includes(l);

/** 화면에 보낼 게임 상태 (정답은 끝난 판에서만) */
export function publicGame(g: VariantRow, reveal?: unknown) {
  return {
    id: g.id,
    kind: g.kind,
    level: g.level,
    puzzle: g.puzzle,
    status: g.status,
    wrongCount: g.wrongs.length,
    score: g.score === null ? null : Number(g.score),
    customId: g.custom_id,
    startedAt: g.created_at,
    finishedAt: g.finished_at,
    ...(g.status !== "playing" && reveal !== undefined ? { answer: reveal } : {}),
  };
}

/** 순위표에 쓸 이름: 계정 이름 > (게스트) guest+번호 > 보낸 닉네임 > 예전 닉네임 */
export async function displayName(admin: Admin, userId: string, raw: unknown, isAnonymous = false) {
  if (isAnonymous) return guestName(userId);
  const { data } = await admin.from("profiles").select("username, nickname").eq("id", userId).maybeSingle<{ username: string | null; nickname: string | null }>();
  const given = typeof raw === "string" ? raw.trim().slice(0, 20) : "";
  return data?.username ?? (given || data?.nickname || "익명");
}
