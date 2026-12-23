-- 성탄 카드 «기도 선물» 짧은 링크 (사장님 결정 2026-12-23: 링크 /g/코드 8자, 기도 글은 주소에 넣지 않는다)
-- 보관: 이름(9자까지)·기도(80자까지)를 만든 날부터 30일 동안만 둔다. 만들 때마다 30일 지난 것을 지운다.
-- 표는 직접 읽고 쓰지 못한다(RLS, 정책 없음) — 아래 두 함수로만. 코드 8자로 한 건씩만 읽을 수 있고 목록은 못 본다.
-- 운영 적용은 사장님이 SQL 편집기에서 실행한다. 적용 전에도 앱은 주소에 담는 방식(/c/코드)으로 보낸다.

create table if not exists public.christmas_gifts (
  code text primary key,
  name text not null default '' check (char_length(name) <= 9),
  prayer text not null check (char_length(prayer) between 1 and 80),
  created_at timestamptz not null default now()
);
create index if not exists christmas_gifts_created_idx on public.christmas_gifts (created_at);
alter table public.christmas_gifts enable row level security;

create or replace function public.create_christmas_gift(p_name text, p_prayer text)
returns text language plpgsql security definer set search_path = public as $$
declare
  v_code text;
  v_try int := 0;
begin
  if p_prayer is null or char_length(btrim(p_prayer)) < 1 or char_length(p_prayer) > 80 then
    raise exception 'bad_prayer';
  end if;
  -- 한꺼번에 너무 많이 만드는 것을 막는다(1분에 120건)
  if (select count(*) from christmas_gifts where created_at > now() - interval '1 minute') >= 120 then
    raise exception 'busy';
  end if;
  delete from christmas_gifts where created_at < now() - interval '30 days';
  loop
    v_code := substr(replace(gen_random_uuid()::text, '-', ''), 1, 8);
    begin
      insert into christmas_gifts (code, name, prayer)
      values (v_code, left(btrim(coalesce(p_name, '')), 9), btrim(p_prayer));
      return v_code;
    exception when unique_violation then
      v_try := v_try + 1;
      if v_try > 5 then raise exception 'code_busy'; end if;
    end;
  end loop;
end $$;

create or replace function public.get_christmas_gift(p_code text)
returns table (name text, prayer text) language sql security definer set search_path = public stable as $$
  select g.name, g.prayer from christmas_gifts g
  where g.code = lower(p_code) and g.created_at > now() - interval '30 days'
  limit 1;
$$;

revoke all on function public.create_christmas_gift(text, text) from public;
revoke all on function public.get_christmas_gift(text) from public;
grant execute on function public.create_christmas_gift(text, text) to anon, authenticated;
grant execute on function public.get_christmas_gift(text) to anon, authenticated;
