-- 이 파일은 여러 번 실행해도 안전하다.

-- 문제 만들기: 사용자가 정답을 정하면 서버가 그 답 하나로만 풀리는 힌트를 만들어 저장한다.
-- 다른 사람은 /p/<id> 링크로 같은 문제를 푼다. 정답·힌트는 서버만 읽는다.
create table if not exists custom_puzzles (
  id uuid primary key default gen_random_uuid(),
  creator_id uuid not null references auth.users(id) on delete cascade,
  creator_name text not null,
  title text not null check (char_length(title) between 1 and 40),
  message text check (message is null or char_length(message) <= 200),
  digit_count int not null,
  hint_level text not null,
  answer jsonb not null,
  hints jsonb not null,
  remaining_pool jsonb not null,
  hidden boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists custom_puzzles_creator_idx on custom_puzzles (creator_id, created_at desc);
alter table custom_puzzles enable row level security;

-- 그 문제로 푼 게임 (한 사람이 한 문제를 한 번)
alter table games add column if not exists custom_id uuid references custom_puzzles(id) on delete set null;
create unique index if not exists games_user_custom_key on games (user_id, custom_id) where custom_id is not null;
create index if not exists games_custom_idx on games (custom_id) where custom_id is not null;
