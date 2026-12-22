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
| `RATE_LIMIT_WINDOW_SECONDS` | | 60 | 게임 생성 rate limit 시간 창 |
| `RATE_LIMIT_MAX_GAMES` | | 5 | 시간 창 안에서 만들 수 있는 최대 게임 수 |
| `LEADERBOARD_LIMIT` | | 20 | 랭킹 표시 개수 |
| `NEXT_PUBLIC_SITE_URL` | | Vercel 도메인 | 대표 주소 (링크 미리보기 이미지 기준). 프로덕션은 `https://deduzzle.duckdns.org` |
| `LEADERBOARD_CACHE_SECONDS` | | 30 | 랭킹 응답 CDN 캐시 시간 (0이면 끔) |

필수 값이 없으면 서버가 어떤 변수가 빠졌는지 알려주는 에러를 냅니다.

DB 스키마는 `supabase/migrations/*.sql`에 있으며, Supabase 프로젝트의 SQL Editor에서 순서대로 실행하거나 `supabase db push`로 적용합니다.

### 관리자 로그인 (Google 계정 + 인증 비밀번호)

처음 화면 오른쪽 위 **관리자 로그인 ↗**(`/admin/login`, 새 탭)에서 2단계로 들어갑니다.

1. **관리자 Google 계정**(`ADMIN_EMAIL`) — 게임에서 이미 그 계정으로 로그인돼 있으면 자동으로 통과, 아니면 Google로 로그인. 다른 계정이면 막힙니다. (관리자 로그인 뒤에는 게임용 계정 이름 만들기로 보내지 않습니다)
2. **인증 비밀번호** — 원문은 어디에도 저장하지 않고 scrypt 해시만 환경변수에 둡니다(`.env*`는 git에 올라가지 않음).

통과하면 그 Google 계정에 묶인 서명 쿠키(httpOnly, 12시간)를 줍니다. Google에서 로그아웃하거나 계정을 바꾸면, 또는 비밀번호를 바꾸면 관리자 권한도 바로 끊깁니다. 비밀번호가 설정돼 있으면 Google 계정의 `role=admin`만으로는 들어올 수 없습니다.

설정: `node scripts/set-admin-password.mjs` → 관리자 Google 이메일 · 인증 비밀번호 · (선택) 힌트를 입력하면 `.env.local`에 `ADMIN_EMAIL`, `ADMIN_PASSWORD_HASH`, `ADMIN_SESSION_SECRET`, `ADMIN_PASSWORD_HINT`가 저장됩니다. 배포 사이트는 Vercel 환경변수에 같은 값을 넣고 다시 배포합니다. 힌트는 로그인 화면 오른쪽 아래 흐린 점을 2초 안에 세 번 누르면 가운데에 뜹니다.

### 새 문의 메일 알림

문의가 들어오면 관리자 메일로 알림이 갑니다. 제목은 `🔔 [Deduzzle 새 문의] 제안 — 내용 앞부분…` 형식이고, 오류 신고는 🚨, 비밀글은 🔒가 붙습니다. 본문의 버튼을 누르면 관리자 문의 화면으로 갑니다. 메일 발송은 [Resend](https://resend.com)를 쓰며, 설정이 없거나 발송에 실패해도 문의 접수는 그대로 됩니다.

| 변수 | 설명 |
| --- | --- |
| `RESEND_API_KEY` | Resend API 키 (resend.com 가입 → API Keys) |
| `ADMIN_NOTIFY_EMAIL` | (선택) 받을 메일. 없으면 `ADMIN_EMAIL` |
| `ADMIN_NOTIFY_FROM` | (선택) 보내는 주소. 없으면 `onboarding@resend.dev` — 이때는 **Resend에 가입한 메일로만** 받을 수 있음 |

### 게임 기록 링크 · 문의 첨부

- 모든 판은 `/g/<게임 id>` 링크로 남습니다: 받은 힌트, 시도 기록(다 푼 판은 칸별 결과), 점수·시간. 프로필의 게임 기록 줄을 누르면 이 페이지로 갑니다.
  - 다 푼 판(숨기지 않은)은 누구나, 진행 중·숨긴 판은 주인과 관리자만 볼 수 있습니다. 진행 중인 판의 정답은 관리자에게만 보입니다.
- 문의를 보낼 때 **내 최근 게임 하나**와 **사진 최대 3장**(PNG·JPG·WEBP·GIF, 장당 5MB)을 붙일 수 있습니다.
  - 사진은 Supabase Storage의 비공개 버킷 `inquiry-attachments`에 저장되고, 관리자 화면에서만 1시간짜리 서명 주소로 보입니다. 서버가 파일 앞부분으로 실제 이미지인지 확인합니다.
  - `supabase/migrations/0007_inquiry_attachments.sql`을 실행해야 동작합니다 (칸 추가 + 버킷 생성).

### 관리자 지정 (Google 계정)

관리자 페이지(`/admin`: 요약 · 리더보드 관리 · 문의)는 서버가 로그인 토큰(JWT)의 서명을 검증하고 `app_metadata.role = "admin"`인지 확인한 뒤, DB의 최신 값과 한 번 더 맞춰 봅니다. 관리자가 아니면 페이지는 404, 관리자 API는 401/403을 돌려줍니다.

문의(`/contact`)는 공개 게시판입니다. 글을 올릴 때 **비밀글**을 고르면 서버가 작성자 본인과 관리자 외에는 닉네임·내용·답변을 지운 채로 내려보냅니다(`toBoardInquiry`). 이메일은 어떤 경우에도 게시판으로 나가지 않고, 관리자는 개인정보가 적힌 공개글을 비밀글로 돌릴 수 있습니다(반대로 공개하지는 못함).

1. `supabase/admin/grant_admin.sql`의 이메일을 바꿔 SQL Editor에서 실행
2. 그 Google 계정으로 로그아웃 후 다시 로그인 (토큰에 권한 반영)
3. 게임 화면 아래 `관리자` 링크 또는 `/admin`으로 접속

권한 해제는 같은 파일의 해제 구문으로 하며, DB를 함께 확인하므로 즉시 반영됩니다.

## 진행 상황

v1 완료 (2026-11-30). 퍼즐 생성·힌트·정답 판정·복기·랭킹·메모·난이도 모드가 프로덕션(https://deduzzle.duckdns.org)에서 실제 Supabase 기준 E2E로 검증된 상태입니다.

- 단위 테스트: `npm test` (vitest)
- 진행 중인 판은 서버(`games.board`)에 자동 저장되어 새로고침·다른 기기에서도 이어집니다
- 게임 시작·정답 제출·추가 힌트는 화면에서 버튼을 잠그고, 서버에서도 한 번만 반영합니다 (시작은 `request_id`, 제출·힌트는 조건부 갱신)
- 배포: GitHub `main`에 머지하면 Vercel이 자동으로 프로덕션 배포, PR마다 미리보기 배포 (환경변수는 `.env.example` 참고)

## 라이선스

TBD
