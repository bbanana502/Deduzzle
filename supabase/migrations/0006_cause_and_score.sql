-- 이 파일은 여러 번 실행해도 안전하다.

-- 오답 원인 보기: 틀린 시도 옆 [원인 보기]를 누르면 그 답이 어긋나는 힌트 하나를 알려주고 감점한다.
-- games.cause_reveals: 이번 판에서 원인을 본 횟수 (점수 계산에 쓴다)
-- attempts.cause: 이미 본 원인 (다시 열어도 추가 감점 없이 그대로 보여준다)
alter table games add column if not exists cause_reveals integer not null default 0;
alter table attempts add column if not exists cause text;

-- 점수 공식 변경: 자릿수·힌트 양과 상관없이 같은 규칙, 시간 반영, 소수점 둘째 자리.
--   점수 = 100 × 자릿수 × 힌트 양 비율(적음 1.0 · 보통 0.8 · 많음 0.6)
--          × (0.5 + 기준시간 / (기준시간 + 걸린 시간))   ← 기준시간 = 자릿수 × 60초
--          × 0.90^오답 × 0.92^추가 힌트 × 0.95^원인 보기
-- (src/lib/puzzle/score.ts 의 calculateScore 와 같은 식)
alter table games alter column score type numeric(10, 2) using score::numeric;

-- 이미 끝난 판도 새 공식으로 다시 계산한다 (저장된 시간·오답·힌트 수로)
update games
set score = round((
  digit_count * 100.0
  * case hint_level when 'normal' then 0.8 when 'many' then 0.6 else 1.0 end
  * (0.5 + (digit_count * 60000.0)
         / (digit_count * 60000.0 + greatest(0, extract(epoch from (finished_at - created_at)) * 1000.0)))
  * power(0.9, wrong_guesses)
  * power(0.92, extra_hints_used)
  * power(0.95, cause_reveals)
)::numeric, 2)
where status = 'won' and finished_at is not null;

-- 전체(자릿수·힌트 양 구분 없는) 리더보드용
create index if not exists games_rank_all_idx on games (score desc) where status = 'won' and hidden = false;
