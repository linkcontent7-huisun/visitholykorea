-- 하루 단위 숫자 세기 — 성탄 카드를 보낸 수, 앱을 연 날 수(방문)  (사장님 결정 2026-12-24)
-- 처음에는 관리자(admin·editor)에게만 보이고, 나중에 쌓이면 아래 «공개로 바꾸기» 한 줄로 홈에 공개한다.
-- 개인정보 없음: 누가·어디서 연 것인지는 저장하지 않는다. 날짜별 숫자(하루에 몇 번)만 쌓는다.
-- 표는 직접 읽고 쓰지 못한다(RLS, 정책 없음) — 아래 함수로만.
-- 운영 적용은 사장님이 SQL 편집기에서 실행한다. 적용 전에도 앱은 정상 동작한다(숫자만 안 보임).
--
-- 주의: christmas_gifts 는 30일 뒤 지워지므로 누적은 그 표를 세지 않고 이 카운터에 따로 쌓는다.
--   이 SQL 을 실행한 시점부터 세므로, 오늘까지 사장님·일꾼이 시험으로 만든 선물은 숫자에 들어가지 않는다.

create table if not exists public.daily_counters (
  day date not null,
  key text not null check (key in ('visit', 'christmas_card')),
  n bigint not null default 0,
  primary key (day, key)
);
alter table public.daily_counters enable row level security;

-- 공개 여부 한 줄 스위치(홈 «성탄 카드 보내기» 버튼의 숫자)
create table if not exists public.app_flags (
  key text primary key,
  value boolean not null default false
);
alter table public.app_flags enable row level security;
insert into public.app_flags (key, value) values ('show_card_count', false)
on conflict (key) do nothing;

-- 한국 날짜 기준 하루 숫자를 1 올린다(허용된 이름만)
create or replace function public.bump_counter(p_key text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if p_key not in ('visit', 'christmas_card') then
    raise exception 'bad_key';
  end if;
  insert into daily_counters (day, key, n)
  values ((now() at time zone 'Asia/Seoul')::date, p_key, 1)
  on conflict (day, key) do update set n = daily_counters.n + 1;
end $$;

-- 선물을 만들 때 카드 수도 같이 올린다(기존 함수에 한 줄만 더함 — 나머지는 20261223120000 그대로)
create or replace function public.create_christmas_gift(p_name text, p_prayer text)
returns text language plpgsql security definer set search_path = public as $$
declare
  v_code text;
  v_try int := 0;
begin
  if p_prayer is null or char_length(btrim(p_prayer)) < 1 or char_length(p_prayer) > 80 then
    raise exception 'bad_prayer';
  end if;
  if (select count(*) from christmas_gifts where created_at > now() - interval '1 minute') >= 120 then
    raise exception 'busy';
  end if;
  delete from christmas_gifts where created_at < now() - interval '30 days';
  loop
    v_code := substr(replace(gen_random_uuid()::text, '-', ''), 1, 8);
    begin
      insert into christmas_gifts (code, name, prayer)
      values (v_code, left(btrim(coalesce(p_name, '')), 9), btrim(p_prayer));
      perform public.bump_counter('christmas_card');
      return v_code;
    exception when unique_violation then
      v_try := v_try + 1;
      if v_try > 5 then raise exception 'code_busy'; end if;
    end;
  end loop;
end $$;

-- 관리자: 최근 60일 날짜별 숫자와 전체 합. 관리자가 아니면 아무것도 돌려주지 않는다.
create or replace function public.get_admin_counts()
returns table (day date, key text, n bigint) language sql security definer set search_path = public stable as $$
  select c.day, c.key, c.n from daily_counters c
  where public.admin_role() in ('admin', 'editor') and c.day > (now() at time zone 'Asia/Seoul')::date - 60
  union all
  select null::date, c.key, sum(c.n)::bigint from daily_counters c
  where public.admin_role() in ('admin', 'editor') group by c.key
  order by 1 desc nulls first, 2;
$$;

-- 홈 버튼용 카드 총수. 관리자이거나 공개 스위치가 켜져 있을 때만 숫자, 아니면 null.
create or replace function public.get_card_total()
returns bigint language sql security definer set search_path = public stable as $$
  select case
    when public.admin_role() in ('admin', 'editor')
      or coalesce((select value from app_flags where key = 'show_card_count'), false)
    then coalesce((select sum(n) from daily_counters where key = 'christmas_card'), 0)
    else null end;
$$;

revoke all on function public.bump_counter(text) from public;
revoke all on function public.get_admin_counts() from public;
revoke all on function public.get_card_total() from public;
grant execute on function public.bump_counter(text) to anon, authenticated;
grant execute on function public.get_admin_counts() to authenticated;
grant execute on function public.get_card_total() to anon, authenticated;

-- ■ 나중에 공개로 바꾸기(한 줄, 다시 비공개로도 같은 방법):
--   update public.app_flags set value = true where key = 'show_card_count';
-- ■ 확인:
--   select * from public.daily_counters order by day desc;
