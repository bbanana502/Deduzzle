-- 힌트 양(= 난이도): few 적음 · normal 적당함 · many 많음. 랭킹은 자릿수 × 힌트 양별로 따로 매긴다.
-- (이지/하드 모드는 없앴다. difficulty 칸은 예전 기록 호환용으로만 남김)
alter table games add column if not exists hint_level text not null default 'few'
  check (hint_level in ('few', 'normal', 'many'));
create index if not exists games_rank_idx on games (digit_count, hint_level, score desc) where status = 'won';
