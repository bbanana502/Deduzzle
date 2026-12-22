import { NextResponse } from "next/server";
import { getAuthInfo } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { escapeLike, validateUsername } from "@/lib/account";
import { getAdmin } from "@/lib/server/admin";

/** 내 계정 상태: 게스트인지, 계정 이름을 정했는지 */
export async function GET() {
  const auth = await getAuthInfo();
  if (!auth) return NextResponse.json({ signedIn: false, isAnonymous: true, username: null, accountsReady: true });
  if (auth.isAnonymous) return NextResponse.json({ signedIn: true, isAnonymous: true, username: null, accountsReady: true });

  const [{ data, error }, adminUser] = await Promise.all([
    createAdminClient().from("profiles").select("username").eq("id", auth.userId).maybeSingle<{ username: string | null }>(),
    getAdmin(),
  ]);
  // DB에 계정 이름 칸이 아직 없으면(마이그레이션 전) 계정 만들기를 요구하지 않는다
  const accountsReady = error?.code !== "42703";
  return NextResponse.json(
    { signedIn: true, isAnonymous: false, username: data?.username ?? null, accountsReady, isAdmin: !!adminUser },
    { headers: { "Cache-Control": "no-store" } }
  );
}

/** 계정 이름 정하기·바꾸기 (Google 로그인 사용자만). 대소문자만 다른 이름도 이미 있으면 안 됨 */
export async function PUT(request: Request) {
  const [auth, body] = await Promise.all([getAuthInfo(), request.json().catch(() => null)]);
  if (!auth) return NextResponse.json({ error: "로그인이 필요합니다." }, { status: 401 });
  if (auth.isAnonymous) return NextResponse.json({ error: "Google로 로그인해야 계정을 만들 수 있어요." }, { status: 403 });

  const username = typeof body?.username === "string" ? body.username.trim() : "";
  const invalid = validateUsername(username);
  if (invalid) return NextResponse.json({ error: invalid }, { status: 400 });

  const admin = createAdminClient();
  const { data: taken } = await admin.from("profiles").select("id").ilike("username", escapeLike(username)).neq("id", auth.userId).limit(1);
  if (taken && taken.length > 0) return NextResponse.json({ error: "이미 쓰고 있는 이름이에요." }, { status: 409 });

  // 계정 이름이 곧 랭킹·성적표에 보이는 닉네임
  const { error } = await admin.from("profiles").upsert({ id: auth.userId, username, nickname: username });
  if (error) {
    if (error.code === "23505") return NextResponse.json({ error: "이미 쓰고 있는 이름이에요." }, { status: 409 });
    if (error.code === "42703") return NextResponse.json({ error: "계정 기능 준비 중이에요. (DB 업데이트 필요)" }, { status: 503 });
    return NextResponse.json({ error: "저장하지 못했어요." }, { status: 500 });
  }
  return NextResponse.json({ username });
}
