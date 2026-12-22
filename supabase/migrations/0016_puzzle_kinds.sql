-- 이 파일은 여러 번 실행해도 안전하다.

-- 새 퍼즐 종류(기호 연산·색 순서·논리 표·한글 단어)의 게임. 문제(공개)와 정답(secret)은 서버만 읽는다.
create table if not exists variant_games (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  nickname text not null,
  kind text not null,
  level text not null,
  puzzle jsonb not null,
  secret jsonb not null,
  status text not null default 'playing' check (status in ('playing', 'won', 'abandoned')),
  -- 틀린 답마다 정답에 가까운 정도 (0~1)
  wrongs jsonb not null default '[]',
  score numeric(10, 2),
  hidden boolean not null default false,
  custom_id uuid references custom_puzzles(id) on delete set null,
  created_at timestamptz not null default now(),
  finished_at timestamptz
);
create index if not exists variant_games_user_idx on variant_games (user_id, kind, created_at desc);
create index if not exists variant_games_rank_idx on variant_games (kind, level, score desc) where status = 'won';
create unique index if not exists variant_games_user_custom_key on variant_games (user_id, custom_id) where custom_id is not null;
alter table variant_games enable row level security;

-- 문제 만들기도 종류별로: kind 와 공개 문제(puzzle)·정답(secret). 숫자 추리(number)는 기존 칸을 그대로 쓴다
alter table custom_puzzles add column if not exists kind text not null default 'number';
alter table custom_puzzles add column if not exists puzzle jsonb;
alter table custom_puzzles add column if not exists secret jsonb;
alter table custom_puzzles alter column answer drop not null;
alter table custom_puzzles alter column hints drop not null;
alter table custom_puzzles alter column remaining_pool drop not null;
