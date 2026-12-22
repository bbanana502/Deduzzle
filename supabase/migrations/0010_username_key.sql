-- 이 파일은 여러 번 실행해도 안전하다.

-- 계정 이름 중복 판단: 대소문자와 띄어쓰기를 무시한다 ("Ban Ana" = "banana").
-- username_key = 띄어쓰기를 뺀 소문자. 이 값이 같으면 같은 이름으로 보고 막는다.
alter table profiles add column if not exists username_key text
  generated always as (lower(replace(username, ' ', ''))) stored;
create unique index if not exists profiles_username_key_unique on profiles (username_key) where username_key is not null;
