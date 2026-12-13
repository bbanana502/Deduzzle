-- 관리자 지정 / 해제 (Supabase SQL Editor에서 실행)
--
-- 권한은 auth.users.raw_app_meta_data.role 에 둔다.
-- app_metadata는 사용자가 스스로 바꿀 수 없고(service_role만 가능) 로그인 토큰(JWT)에 그대로 실려서,
-- 서버가 토큰 서명을 검증한 뒤 role을 읽고, 한 번 더 DB의 최신 값과 맞춰 본다 (src/lib/server/admin.ts).
--
-- 지정한 뒤에는 그 계정으로 로그아웃했다가 다시 로그인해야(또는 최대 1시간 뒤 토큰 갱신) 토큰에 반영된다.
-- Google로 로그인한 계정만 가능 (게스트는 관리자가 될 수 없다).

-- 지정
update auth.users
set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb) || '{"role": "admin"}'::jsonb
where email = 'admin@example.com';

-- 해제 (DB를 함께 확인하므로 해제는 즉시 반영된다)
-- update auth.users set raw_app_meta_data = raw_app_meta_data - 'role' where email = 'admin@example.com';

-- 현재 관리자 목록
-- select id, email from auth.users where raw_app_meta_data->>'role' = 'admin';
