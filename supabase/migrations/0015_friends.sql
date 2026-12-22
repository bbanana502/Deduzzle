-- 이 파일은 여러 번 실행해도 안전하다.

-- 친구: user_id가 friend_id에게 요청 → 받은 사람이 수락하면 accepted (서로 친구)
-- 계정 이름이 있는 Google 계정끼리만. 서버(service role)만 읽고 쓴다.
create table if not exists friendships (
  user_id uuid not null references auth.users(id) on delete cascade,
  friend_id uuid not null references auth.users(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'accepted')),
  created_at timestamptz not null default now(),
  accepted_at timestamptz,
  primary key (user_id, friend_id),
  check (user_id <> friend_id)
);
create index if not exists friendships_friend_idx on friendships (friend_id, status);
alter table friendships enable row level security;
