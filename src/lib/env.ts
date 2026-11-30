/**
 * 환경변수를 한곳에서 읽고 검증한다. 운영 중 조정이 필요한 값(rate limit, 랭킹 개수 등)은
 * 전부 env로 빼고, 값이 없으면 안전한 기본값을 쓴다.
 */

function required(name: string, value: string | undefined): string {
  if (!value) {
    throw new Error(`환경변수 ${name}이(가) 설정되지 않았습니다. .env.example을 참고하세요.`);
  }
  return value;
}

function int(value: string | undefined, fallback: number, min = 1): number {
  const n = Number(value);
  return Number.isInteger(n) && n >= min ? n : fallback;
}

// NEXT_PUBLIC_* 는 빌드 시점에 인라인되므로 반드시 process.env.XXX 형태로 직접 참조해야 한다.
export const publicEnv = {
  supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL,
  supabaseAnonKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  // 폼(클라이언트)과 API 검증(서버)이 같은 상한을 쓰도록 공개 env로 둔다.
  maxHintCount: int(process.env.NEXT_PUBLIC_MAX_HINT_COUNT, 40),
  // Supabase에서 Google provider를 켠 뒤 true로. 꺼져 있으면 로그인 버튼을 숨긴다.
  googleLogin: process.env.NEXT_PUBLIC_ENABLE_GOOGLE_LOGIN === "true",
};

export function isSupabaseConfigured() {
  return Boolean(publicEnv.supabaseUrl && publicEnv.supabaseAnonKey);
}

export function supabasePublicConfig() {
  return {
    url: required("NEXT_PUBLIC_SUPABASE_URL", publicEnv.supabaseUrl),
    anonKey: required("NEXT_PUBLIC_SUPABASE_ANON_KEY", publicEnv.supabaseAnonKey),
  };
}

/** 서버 전용. 클라이언트 코드에서 import 하지 말 것. */
export function serviceRoleKey() {
  return required("SUPABASE_SERVICE_ROLE_KEY", process.env.SUPABASE_SERVICE_ROLE_KEY);
}

/** 서버 전용 게임 설정값 (모두 선택, 기본값 있음). */
export const gameConfig = {
  maxHintCount: publicEnv.maxHintCount,
  rateLimitWindowMs: int(process.env.RATE_LIMIT_WINDOW_SECONDS, 60) * 1000,
  rateLimitMaxGames: int(process.env.RATE_LIMIT_MAX_GAMES, 5),
  leaderboardLimit: int(process.env.LEADERBOARD_LIMIT, 20),
  leaderboardCacheSeconds: int(process.env.LEADERBOARD_CACHE_SECONDS, 30, 0),
};
