-- 이 파일은 여러 번 실행해도 안전하다.

-- 문의 제목: 게시판에서 제목·본문으로 검색한다. 예전 글은 제목이 없으면 본문 첫 줄을 제목처럼 보여준다.
alter table inquiries add column if not exists title text;
alter table inquiries drop constraint if exists inquiries_title_length;
alter table inquiries add constraint inquiries_title_length check (title is null or char_length(title) between 1 and 60);
