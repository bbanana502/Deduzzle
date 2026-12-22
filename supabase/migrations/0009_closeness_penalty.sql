-- 이 파일은 여러 번 실행해도 안전하다 (같은 값으로 다시 계산될 뿐).

-- 오답 감점을 "정답에 가까울수록 덜" 로 바꾼다.
--   오답 하나의 계수 = 1 − (0.04 + 0.06 × (1 − 자리까지 맞은 칸 비율))
--   → 하나도 못 맞히면 0.90 (예전과 같음), 거의 다 맞히면 0.96에 가까움
-- 이미 끝난 판도 저장된 시도 기록으로 다시 계산한다. (src/lib/puzzle/score.ts 의 calculateScore 와 같은 식)
with wrong as (
  select
    a.game_id,
    exp(sum(ln(
      1 - (0.04 + 0.06 * (1 - (
        select count(*)::numeric
        from jsonb_array_elements(a.guess) with ordinality as x(v, i)
        where x.v = g.answer -> (x.i::int - 1)
      ) / g.digit_count))
    ))) as factor
  from attempts a
  join games g on g.id = a.game_id
  where a.is_correct = false and g.status = 'won'
  group by a.game_id
)
update games g
set score = round((
  g.digit_count * 100.0
  * case g.hint_level when 'normal' then 0.8 when 'many' then 0.6 else 1.0 end
  * (0.5 + (g.digit_count * 60000.0)
         / (g.digit_count * 60000.0 + greatest(0, extract(epoch from (g.finished_at - g.created_at)) * 1000.0)))
  * coalesce((select w.factor from wrong w where w.game_id = g.id), 1)
  * power(0.92, g.extra_hints_used)
  * power(0.95, g.cause_reveals)
)::numeric, 2)
where g.status = 'won' and g.finished_at is not null;
