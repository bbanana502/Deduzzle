import type { NextRequest } from "next/server";
import { getAuthInfo } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { jsonError, jsonNoStore } from "@/lib/server/http";
import { normalizeUsername, validateUsername } from "@/lib/account";
import { isUsernameTaken } from "@/lib/server/username";

/** 계정 이름을 쓸 수 있는지 미리 확인 (입력하는 동안). ?name= */
export async function GET(request: NextRequest) {
  const auth = await getAuthInfo();
  if (!auth || auth.isAnonymous) return jsonError("Google로 로그인해야 해요.", 401);
  const name = normalizeUsername(request.nextUrl.searchParams.get("name") ?? "");
  const invalid = validateUsername(name);
  if (invalid) return jsonNoStore({ available: false, reason: invalid });
  const taken = await isUsernameTaken(createAdminClient(), name, auth.userId);
  return jsonNoStore({ available: !taken, reason: taken ? "이미 쓰고 있는 이름이에요." : null });
}
