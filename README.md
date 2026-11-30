# Deduzzle

**플레이: https://deduzzle.duckdns.org** (또는 https://deduzzle.vercel.app)

힌트만으로 숨겨진 숫자를 추론하는 로직 퍼즐 게임입니다. 시행착오(트라이얼 앤 에러)로는 풀 수 없고, 오직 논리적 추론만으로 단 하나의 정답에 도달하도록 설계되어 있습니다.

## 컨셉

- 3~8자리 자연수. 같은 숫자가 여러 번 나올 수 있음 (예: 47723). 맨 앞자리만 0이 아님
- 힌트 15종: 홀짝, 대소 비교, 같다/다르다, 합·차·곱, 범위, 배수, 포함/제외, 특정 숫자 등장 횟수, 중복 여부, 서로 다른 숫자 종류 수, 짝수 개수, N보다 큰 숫자 개수, 커지는 지점 개수
- 힌트는 적게(5자리 3~6개), 대신 전부 엮어야 풀림: 사람식 추론기(후보 지우기 + 가정→모순)로 끝까지 풀리는 것만 출제하고, 하나라도 빼면 추론이 막히는 최소 조합만 제시
- 정답 시도 시 맞았는지 틀렸는지만 알려주고, 어느 자리가 맞았는지는 알려주지 않음 (트라이얼로 뚫는 것을 방지)
- 정답을 맞히면 그동안의 모든 시도 기록을 자리별로 복기해서 보여줌 (어디서 잘못 추론했는지 확인 가능)
- 플레이 중 힌트가 더 필요하면 추가 힌트를 요청할 수 있음 (단, 점수에 반영됨)
- 스도쿠식 화면: 큰 숫자 칸 + 키패드, 칸 안 연필 메모, 힌트 체크, 키보드 조작, 자유 메모
- Easy 모드(오답 시 자리별 정확/포함/불일치 색 피드백) / Hard 모드(정오답만 공개) 난이도 선택

## 기술 스택

- **Frontend**: Next.js (App Router) + TypeScript + Tailwind CSS + Zustand
- **Backend**: Next.js API Routes (퍼즐 생성 및 정답 비교는 서버에서만 처리, 클라이언트에 정답 노출 안 함)
- **DB/Auth**: Supabase (Postgres + Auth, 익명 로그인) — 게임 기록 저장, 랭킹 기능
- **배포**: Vercel (함수 지역 `icn1` 서울, Supabase와 같은 권역)

## 시작하기

```bash
npm install
npm run dev
```

`.env.example`을 `.env.local`로 복사해서 값을 채웁니다.

```bash
cp .env.example .env.local
```

| 변수 | 필수 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | ✅ | | Supabase **Project Settings > API** |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | ✅ | | 〃 |
| `SUPABASE_SERVICE_ROLE_KEY` | ✅ | | 서버 전용. 절대 `NEXT_PUBLIC_` 붙이지 말 것 |
| `NEXT_PUBLIC_MAX_HINT_COUNT` | | 40 | 요청 가능한 최대 힌트 수 (폼·서버 공통, 빌드 시 반영) |
| `NEXT_PUBLIC_ENABLE_GOOGLE_LOGIN` | | false | `true`면 Google 로그인 버튼 표시. Supabase에서 Google provider와 Manual linking을 먼저 켜야 함 |
| `RATE_LIMIT_WINDOW_SECONDS` | | 60 | 게임 생성 rate limit 시간 창 |
| `RATE_LIMIT_MAX_GAMES` | | 5 | 시간 창 안에서 만들 수 있는 최대 게임 수 |
| `LEADERBOARD_LIMIT` | | 20 | 랭킹 표시 개수 |
| `NEXT_PUBLIC_SITE_URL` | | Vercel 도메인 | 대표 주소 (링크 미리보기 이미지 기준). 프로덕션은 `https://deduzzle.duckdns.org` |
| `LEADERBOARD_CACHE_SECONDS` | | 30 | 랭킹 응답 CDN 캐시 시간 (0이면 끔) |

필수 값이 없으면 서버가 어떤 변수가 빠졌는지 알려주는 에러를 냅니다.

DB 스키마는 `supabase/migrations/*.sql`에 있으며, Supabase 프로젝트의 SQL Editor에서 순서대로 실행하거나 `supabase db push`로 적용합니다.

## 진행 상황

v1 완료 (2026-11-30). 퍼즐 생성·힌트·정답 판정·복기·랭킹·메모·난이도 모드가 프로덕션(https://deduzzle.duckdns.org)에서 실제 Supabase 기준 E2E로 검증된 상태입니다.

- 단위 테스트: `npm test` (vitest)
- 배포: GitHub `main`에 머지하면 Vercel이 자동으로 프로덕션 배포, PR마다 미리보기 배포 (환경변수는 `.env.example` 참고)

## 라이선스

TBD
