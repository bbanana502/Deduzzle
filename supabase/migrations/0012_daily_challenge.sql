-- 이 파일은 여러 번 실행해도 안전하다.

-- 오늘의 퍼즐: 한국 날짜마다 문제 하나. 그날 처음 요청이 올 때 서버가 만들어 저장한다.
create table if not exists daily_puzzles (
  day date primary key,
  digit_count int not null,
  hint_level text not null,
  answer jsonb not null,
  hints jsonb not null,
  remaining_pool jsonb not null,
  created_at timestamptz not null default now()
);
alter table daily_puzzles enable row level security; -- 서버(service role)만 읽는다 (정답이 들어 있음)

-- 게임이 어디서 왔는지: 오늘의 퍼즐(daily_day) 또는 친구 도전(challenge_of = 도전한 원래 판)
alter table games add column if not exists daily_day date;
alter table games add column if not exists challenge_of uuid references games(id) on delete set null;
-- 오늘의 퍼즐은 한 사람이 하루에 한 판
create unique index if not exists games_user_daily_key on games (user_id, daily_day) where daily_day is not null;
create index if not exists games_daily_rank_idx on games (daily_day, score desc) where daily_day is not null and status = 'won';
create index if not exists games_challenge_idx on games (challenge_of) where challenge_of is not null;
