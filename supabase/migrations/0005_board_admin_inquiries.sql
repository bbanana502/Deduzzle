-- 이 파일은 여러 번 실행해도 안전하다 (이미 실행했다면 다시 실행하면 빠진 부분만 추가된다).

-- 1) 진행 중인 판의 보드(입력·메모·시간)를 서버에 자동 저장한다.
--    새로고침하거나 다른 기기에서 들어와도 그대로 이어서 풀 수 있게.
alter table games add column if not exists board jsonb;
alter table games add column if not exists board_saved_at timestamptz;

-- 2) 같은 "게임 시작" 요청이 두 번 들어와도(더블 클릭, 네트워크 재전송) 판은 하나만 만든다.
--    클라이언트가 시작 버튼을 누를 때마다 만든 request_id를 보내고, 같은 사용자·같은 id면 기존 판을 돌려준다.
alter table games add column if not exists request_id uuid;
create unique index if not exists games_user_request_key on games (user_id, request_id) where request_id is not null;

-- 3) 이어하기 목록에서 "삭제"한 판. 기록은 남기되 이어하기 대상에서 빠진다.
alter table games drop constraint if exists games_status_check;
alter table games add constraint games_status_check check (status in ('playing', 'won', 'abandoned'));
create index if not exists games_user_playing_idx on games (user_id, created_at desc) where status = 'playing';

-- 4) 관리자가 리더보드에서 숨긴 기록 (부정 기록 등). 삭제하지 않고 순위에서만 뺀다.
alter table games add column if not exists hidden boolean not null default false;
drop index if exists games_rank_idx;
create index if not exists games_rank_idx on games (digit_count, hint_level, score desc) where status = 'won' and hidden = false;

-- 5) 문의
create table if not exists inquiries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  nickname text,
  email text,
  category text not null default 'other' check (category in ('bug', 'puzzle', 'account', 'suggestion', 'other')),
  message text not null check (char_length(message) between 1 and 2000),
  status text not null default 'open' check (status in ('open', 'answered', 'closed')),
  reply text,
  replied_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists inquiries_status_created_idx on inquiries (status, created_at desc);
create index if not exists inquiries_user_created_idx on inquiries (user_id, created_at desc);

-- 문의 게시판: 공개글은 누구나 읽고, 비밀글(is_private)은 작성자와 관리자만 읽는다.
-- 이미 있던 문의는 비공개로 보냈던 것이니 기본값을 true로 두어 그대로 비밀글이 된다. (새 글은 API가 항상 값을 정해서 넣는다)
alter table inquiries add column if not exists is_private boolean not null default true;
create index if not exists inquiries_created_idx on inquiries (created_at desc);

-- 다른 테이블과 같이 정책 없이 RLS만 켠다: 클라이언트 직접 접근은 전부 막히고 서버(service_role)만 읽고 쓴다.
alter table inquiries enable row level security;

-- 관리자 지정은 마이그레이션이 아니라 SQL Editor에서 직접 (supabase/admin/grant_admin.sql 참고).
