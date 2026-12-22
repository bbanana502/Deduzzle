-- 이 파일은 여러 번 실행해도 안전하다.

-- 문의에 게임 기록과 사진을 붙인다.
-- inquiries.game_id     : 함께 보낸 게임 기록 (/g/<id> 링크). 판이 지워지면 비워진다.
-- inquiries.attachments : 사진 파일 경로 (Storage 'inquiry-attachments' 버킷 안, "<user_id>/<파일>")
alter table inquiries add column if not exists game_id uuid references games(id) on delete set null;
alter table inquiries add column if not exists attachments text[] not null default '{}';

-- 사진 보관함: 비공개 버킷. 서버(service role)만 올리고, 관리자 화면에는 잠깐 유효한 서명 주소로만 보여준다.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('inquiry-attachments', 'inquiry-attachments', false, 5242880, array['image/png', 'image/jpeg', 'image/webp', 'image/gif'])
on conflict (id) do nothing;
