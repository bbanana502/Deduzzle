import type { VariantKind, VariantLevel } from "@/lib/variants/common";
import { request } from "./http";

export type VariantGame = {
  id: string;
  kind: VariantKind;
  level: VariantLevel;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  puzzle: any;
  status: "playing" | "won" | "abandoned";
  wrongCount: number;
  score: number | null;
  customId: string | null;
  startedAt: string;
  finishedAt: string | null;
  answer?: unknown;
};

export function startVariant(payload: { kind: VariantKind; level: VariantLevel; nickname?: string } | { customId: string; nickname?: string }) {
  return request<VariantGame>("/api/variants", { method: "POST", json: payload });
}
export function fetchVariant(id: string) {
  return request<VariantGame>(`/api/variants/${id}`, { cache: "no-store" });
}
export function fetchActiveVariant(kind: VariantKind) {
  return request<{ game: VariantGame | null }>(`/api/variants/active?kind=${kind}`, { cache: "no-store" }).then((r) => r.game);
}
export type VariantGuessResult = { correct: boolean; retry?: string; wrongCount: number; score?: number; timeMs?: number; answer?: unknown };
export function guessVariant(id: string, guess: unknown) {
  return request<VariantGuessResult>(`/api/variants/${id}/guess`, { method: "POST", json: { guess } });
}
export function giveUpVariant(id: string) {
  return request<{ answer: unknown }>(`/api/variants/${id}/give-up`, { method: "POST" });
}
export type VariantRankRow = { rank: number; nickname: string; score: number; timeMs: number; attempts: number; isMe: boolean };
export function fetchVariantBoard(kind: VariantKind, level: VariantLevel) {
  return request<{ top: VariantRankRow[]; me: VariantRankRow | null; players: number }>(`/api/variants/leaderboard?kind=${kind}&level=${level}`, { cache: "no-store" });
}
