import type { NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireAdminApi } from "@/lib/server/admin";
import { jsonError, jsonNoStore } from "@/lib/server/http";
import { escapeLike } from "@/lib/account";
import { MIN_DIGITS, MAX_DIGITS } from "@/lib/puzzle/constants";

const PAGE = 50;

type Row = {
  id: string;
  user_id: string;
  nickname: string;
  digit_count: number;
  hint_level: "few" | "normal" | "many";
  score: number;
  wrong_guesses: number;
  extra_hints_used: number;
  created_at: string;
  finished_at: string;
  hidden: boolean;
};

/**
 * 리더보드 관리용 기록 목록 (끝난 판, 최신순, ?before=finished_at 으로 다음 페이지).
 * 필터: digitCount, level, q(닉네임 일부), hidden(all | only | none)
 */
export async function GET(request: NextRequest) {
  const { denied } = await requireAdminApi();
  if (denied) return denied;

  const sp = request.nextUrl.searchParams;
  const digitCount = Number(sp.get("digitCount"));
  const level = sp.get("level");
  const q = sp.get("q")?.trim().slice(0, 40);
  const hidden = sp.get("hidden");
  const before = sp.get("before");

  const admin = createAdminClient();
  let query = admin
    .from("games")
    .select("id, user_id, nickname, digit_count, hint_level, score, wrong_guesses, extra_hints_used, created_at, finished_at, hidden")
    .eq("status", "won")
    .order("finished_at", { ascending: false })
    .limit(PAGE + 1);
  if (Number.isInteger(digitCount) && digitCount >= MIN_DIGITS && digitCount <= MAX_DIGITS) query = query.eq("digit_count", digitCount);
  if (level === "few" || level === "normal" || level === "many") query = query.eq("hint_level", level);
  if (q) query = query.ilike("nickname", `%${escapeLike(q)}%`);
  if (hidden === "only") query = query.eq("hidden", true);
  if (hidden === "none") query = query.eq("hidden", false);
  if (before) query = query.lt("finished_at", before);

  const { data, error } = await query.returns<Row[]>();
  if (error) return jsonError("기록을 불러오지 못했어요.", 500);

  const rows = (data ?? []).slice(0, PAGE);
  const ids = [...new Set(rows.map((r) => r.user_id))];
  const { data: profiles } = ids.length
    ? await admin.from("profiles").select("id, username").in("id", ids).not("username", "is", null)
    : { data: [] as { id: string; username: string }[] };
  const nameOf = new Map((profiles ?? []).map((p) => [p.id as string, p.username as string]));

  return jsonNoStore({
    games: rows.map((r) => ({
      id: r.id,
      nickname: r.nickname,
      username: nameOf.get(r.user_id) ?? null,
      digit_count: r.digit_count,
      hint_level: r.hint_level,
      score: Number(r.score),
      attempts: r.wrong_guesses + 1,
      extra_hints: r.extra_hints_used,
      time_ms: Math.max(0, new Date(r.finished_at).getTime() - new Date(r.created_at).getTime()),
      finished_at: r.finished_at,
      hidden: r.hidden,
    })),
    nextBefore: (data ?? []).length > PAGE ? rows[rows.length - 1].finished_at : null,
  });
}
