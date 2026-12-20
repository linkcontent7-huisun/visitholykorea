-- 3D 기도 트리의 봉헌초 (사장님 결정 2026-12-20, 기본안: 로그인 없이 · 기기 열쇠로 «내 초» 찾기)
-- 초는 켠 뒤 7일에 걸쳐 줄어들다 꺼진다. 다시 와서 «살피면» 하루 한 번 시간이 늘어난다(최대 켠 날부터 7일 치를 다시 채운 만큼).
-- 표는 직접 읽고 쓰지 못한다(RLS, 정책 없음) — 아래 세 함수로만. 운영 적용은 사장님이 SQL 편집기에서 실행한다.

create table if not exists public.prayer_tree_candles (
  id uuid primary key default gen_random_uuid(),
  tree text not null,                                   -- 트리 이름(예: myeongdong)
  owner_key text not null,                              -- 기기에 저장된 무작위 열쇠(누구인지 알 수 없는 값)
  intention int not null check (intention between 0 and 9),
  display_name text not null check (char_length(display_name) between 1 and 12),
  lit_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '7 days',
  last_extended_on date
);
create index if not exists prayer_tree_candles_tree_idx on public.prayer_tree_candles (tree, expires_at desc);
create index if not exists prayer_tree_candles_owner_idx on public.prayer_tree_candles (tree, owner_key);
alter table public.prayer_tree_candles enable row level security;

-- 트리의 초 집계 + 최근 초(이름·지향·남은 시간) + 내 초
create or replace function public.tree_summary(p_tree text, p_key text)
returns jsonb language sql security definer set search_path = public stable as $$
  select jsonb_build_object(
    'total', (select count(*) from prayer_tree_candles where tree = p_tree and expires_at > now()),
    'recent', coalesce((select jsonb_agg(r) from (
        select intention, display_name, lit_at, expires_at, (owner_key = p_key) as mine
        from prayer_tree_candles where tree = p_tree and expires_at > now()
        order by lit_at desc limit 150) r), '[]'::jsonb),
    'mine', coalesce((select jsonb_agg(m) from (
        select id, intention, lit_at, expires_at, (last_extended_on is distinct from current_date) as can_extend
        from prayer_tree_candles where tree = p_tree and owner_key = p_key and expires_at > now()
        order by lit_at desc) m), '[]'::jsonb));
$$;

-- 초 올리기: 한 기기당 켜져 있는 초 3개까지
create or replace function public.tree_light(p_tree text, p_key text, p_intention int, p_name text)
returns text language plpgsql security definer set search_path = public as $$
begin
  if p_key is null or char_length(p_key) < 16 then raise exception 'bad_key'; end if;
  if (select count(*) from prayer_tree_candles where tree = p_tree and owner_key = p_key and expires_at > now()) >= 3 then
    raise exception 'limit_reached';
  end if;
  insert into prayer_tree_candles (tree, owner_key, intention, display_name)
  values (p_tree, p_key, p_intention, left(btrim(coalesce(nullif(p_name, ''), '순례자')), 12));
  return 'ok';
end $$;

-- 내 초 살피기: 하루 한 번, 남은 시간을 2일 늘린다(켠 날부터 7일 치를 넘지 않게 지금부터 7일까지)
create or replace function public.tree_extend(p_tree text, p_key text)
returns int language plpgsql security definer set search_path = public as $$
declare n int;
begin
  update prayer_tree_candles
     set expires_at = least(expires_at + interval '2 days', now() + interval '7 days'), last_extended_on = current_date
   where tree = p_tree and owner_key = p_key and expires_at > now() and last_extended_on is distinct from current_date;
  get diagnostics n = row_count;
  return n;
end $$;

grant execute on function public.tree_summary(text, text) to anon, authenticated;
grant execute on function public.tree_light(text, text, int, text) to anon, authenticated;
grant execute on function public.tree_extend(text, text) to anon, authenticated;
