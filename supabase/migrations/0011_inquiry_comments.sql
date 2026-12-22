-- 이 파일은 여러 번 실행해도 안전하다.

-- 문의 댓글: 답변이 달린 뒤에는 글을 고칠 수 없고, 대신 작성자와 관리자가 그 밑에 댓글로 이어서 이야기한다.
-- is_admin = 관리자가 쓴 댓글 (관리자 쿠키로 확인). 문의가 지워지면 댓글도 함께 지워진다.
create table if not exists inquiry_comments (
  id uuid primary key default gen_random_uuid(),
  inquiry_id uuid not null references inquiries(id) on delete cascade,
  user_id uuid references auth.users(id) on delete set null,
  is_admin boolean not null default false,
  body text not null check (char_length(body) between 1 and 1000),
  created_at timestamptz not null default now()
);
create index if not exists inquiry_comments_inquiry_idx on inquiry_comments (inquiry_id, created_at);
-- 서버(service role)만 읽고 쓴다
alter table inquiry_comments enable row level security;

-- 마지막으로 관리자가 반응한 시각(답변·관리자 댓글): 작성자 알림 배지에 쓴다
alter table inquiries add column if not exists last_admin_at timestamptz;
update inquiries set last_admin_at = replied_at where last_admin_at is null and replied_at is not null;

-- "해결됨"은 "답변 완료"로 합친다
update inquiries set status = 'answered' where status = 'closed';
