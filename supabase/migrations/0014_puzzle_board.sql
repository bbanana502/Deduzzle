-- 이 파일은 여러 번 실행해도 안전하다.

-- 문제 게시판: 만든 문제를 공개로 올리면 /puzzles 게시판에 보인다 (기존 문제는 비공개로 둔다)
alter table custom_puzzles add column if not exists is_public boolean not null default false;
create index if not exists custom_puzzles_public_idx on custom_puzzles (created_at desc) where is_public and not hidden;

-- 좋아요 (한 사람 한 번)
create table if not exists puzzle_likes (
  puzzle_id uuid not null references custom_puzzles(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (puzzle_id, user_id)
);
alter table puzzle_likes enable row level security;

-- 신고 (한 사람 한 번). 3명이 신고하면 자동으로 숨기고 관리자가 확인한다
create table if not exists puzzle_reports (
  puzzle_id uuid not null references custom_puzzles(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  reason text check (reason is null or char_length(reason) <= 200),
  created_at timestamptz not null default now(),
  primary key (puzzle_id, user_id)
);
alter table puzzle_reports enable row level security;
