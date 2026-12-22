import { getAuthInfo } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { jsonError, jsonNoStore } from "@/lib/server/http";
import { generatePuzzle, type HintLevel } from "@/lib/puzzle/engine";
import { parseSecret, validateCustom } from "@/lib/customPuzzle";

// 도배 방지: 한 사람이 1시간에 10문제까지
const WINDOW_MS = 60 * 60_000;
const MAX_PER_WINDOW = 10;

/**
 * 문제 만들기: { secret: "7044", hintLevel, title, message?, nickname? }
 * 서버가 그 정답 하나로만 추론되는 힌트를 만들어 저장하고 id를 돌려준다. 정답·힌트는 응답에 넣지 않는다.
 */
export async function POST(request: Request) {
  const [auth, body] = await Promise.all([getAuthInfo(), request.json().catch(() => null)]);
  if (!auth) return jsonError("로그인이 필요합니다.", 401);

  const secret = parseSecret(typeof body?.secret === "string" ? body.secret : "");
  if ("error" in secret) return jsonError(secret.error, 400);
  const title = typeof body?.title === "string" ? body.title : "";
  const message = typeof body?.message === "string" ? body.message : "";
  const invalid = validateCustom({ title, message });
  if (invalid) return jsonError(invalid, 400);
  const level: HintLevel = body?.hintLevel === "few" || body?.hintLevel === "many" ? body.hintLevel : "normal";

  const admin = createAdminClient();
  const since = new Date(Date.now() - WINDOW_MS).toISOString();
  const [{ count, error: countError }, { data: profile }] = await Promise.all([
    admin.from("custom_puzzles").select("id", { count: "exact", head: true }).eq("creator_id", auth.userId).gte("created_at", since),
    admin.from("profiles").select("username, nickname").eq("id", auth.userId).maybeSingle<{ username: string | null; nickname: string | null }>(),
  ]);
  if (countError) return jsonError("문제 만들기를 준비 중이에요.", 503);
  if ((count ?? 0) >= MAX_PER_WINDOW) return jsonError("문제를 너무 많이 만들었어요. 잠시 후 다시 해 주세요.", 429);
  const name = profile?.username ?? (typeof body?.nickname === "string" && body.nickname.trim() ? body.nickname.trim().slice(0, 20) : profile?.nickname ?? "익명");

  let p;
  try {
    p = generatePuzzle(secret.digits.length, 1, 1200, level, secret.digits);
  } catch {
    return jsonError("이 숫자로는 힌트만으로 풀리는 문제를 만들지 못했어요. 다른 숫자로 해 보세요.", 422);
  }

  const { data, error } = await admin
    .from("custom_puzzles")
    .insert({
      creator_id: auth.userId,
      creator_name: name,
      title: title.trim(),
      message: message.trim() || null,
      digit_count: secret.digits.length,
      hint_level: level,
      answer: p.answer,
      hints: p.hints,
      remaining_pool: p.remainingPool,
    })
    .select("id")
    .single<{ id: string }>();
  if (error || !data) return jsonError("문제를 저장하지 못했어요.", 500);
  return jsonNoStore({ id: data.id, hintCount: p.hints.length }, { status: 201 });
}
