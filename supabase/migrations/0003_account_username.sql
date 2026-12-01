-- 계정 이름(아이디): Google로 로그인한 사용자가 한 번 정해서 계속 쓰는 고유한 이름.
-- 프로필 주소(/u/이름)와 랭킹·게임 기록에 쓰인다. 대소문자만 다른 이름은 같은 이름으로 본다.
alter table profiles add column if not exists username text;
create unique index if not exists profiles_username_lower_key on profiles (lower(username));

-- 프로필의 게임 기록은 사용자별 최신순으로 읽는다
create index if not exists games_user_created_idx on games (user_id, created_at desc);
