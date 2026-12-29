-- 카드 링크 보관 기간: 새로 보내는 카드만 1년 (2026-12-28 사장님 «새 카드만 1년»)
-- 이미 보낸 카드(12/27 까지)는 보낼 때 안내한 대로 30일 뒤 지운다 — 행마다 «언제까지 보관»을 적어 둔다.
-- 앞의 마이그레이션(20261223·20261224·20261227130000)은 고치지 않고, 같은 함수들을 이 파일에서 다시 만든다.
-- 운영 적용은 사장님 승낙 뒤. 앱이 «1년»이라고 안내하므로 이 SQL 을 먼저 적용하고 배포한다.

-- 1) 행마다 보관 기한
alter table public.christmas_gifts add column if not exists keep_until timestamptz;
-- 개인정보 안내가 «2026년 12월 28일부터 보내는 카드는 1년»이라 그날(한국 시각) 0시부터 만든 행은 1년으로 맞춘다
update public.christmas_gifts
   set keep_until = created_at + case when created_at >= timestamptz '2026-12-28 00:00:00+09'
                                      then interval '1 year' else interval '30 days' end
 where keep_until is null;
alter table public.christmas_gifts alter column keep_until set default now() + interval '1 year';
alter table public.christmas_gifts alter column keep_until set not null;
create index if not exists christmas_gifts_keep_until_idx on public.christmas_gifts (keep_until);

-- 2) 성탄 카드 만들기(80자) — 지우는 기준만 keep_until 로 바꾼다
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
  delete from christmas_gifts where keep_until < now();
  loop
    v_code := substr(replace(gen_random_uuid()::text, '-', ''), 1, 8);
    begin
      insert into christmas_gifts (code, name, prayer, keep_until)
      values (v_code, left(btrim(coalesce(p_name, '')), 9), btrim(p_prayer), now() + interval '1 year');
      perform public.bump_counter('christmas_card');
      return v_code;
    exception when unique_violation then
      v_try := v_try + 1;
      if v_try > 5 then raise exception 'code_busy'; end if;
    end;
  end loop;
end $$;

-- 3) 계절 카드 만들기(성탄 80자 · 새해 150자) — 같은 변경
create or replace function public.create_card_gift(p_kind text, p_name text, p_prayer text)
returns text language plpgsql security definer set search_path = public as $$
declare
  v_code text;
  v_try int := 0;
begin
  if p_kind not in ('christmas', 'newyear') then
    raise exception 'bad_kind';
  end if;
  if p_prayer is null or char_length(btrim(p_prayer)) < 1
     or char_length(p_prayer) > (case when p_kind = 'newyear' then 150 else 80 end) then
    raise exception 'bad_prayer';
  end if;
  if (select count(*) from christmas_gifts where created_at > now() - interval '1 minute') >= 120 then
    raise exception 'busy';
  end if;
  delete from christmas_gifts where keep_until < now();
  loop
    v_code := substr(replace(gen_random_uuid()::text, '-', ''), 1, 8);
    begin
      insert into christmas_gifts (code, name, prayer, keep_until)
      values (v_code, left(btrim(coalesce(p_name, '')), 9), btrim(p_prayer), now() + interval '1 year');
      perform public.bump_counter_internal(case when p_kind = 'newyear' then 'newyear_card' else 'christmas_card' end);
      return v_code;
    exception when unique_violation then
      v_try := v_try + 1;
      if v_try > 5 then raise exception 'code_busy'; end if;
    end;
  end loop;
end $$;

-- 4) 링크 열기 — 보관 기한 안의 것만
create or replace function public.get_christmas_gift(p_code text)
returns table (name text, prayer text) language sql security definer set search_path = public stable as $$
  select g.name, g.prayer from christmas_gifts g
  where g.code = lower(p_code) and g.keep_until > now()
  limit 1;
$$;

revoke all on function public.create_christmas_gift(text, text) from public;
revoke all on function public.create_card_gift(text, text, text) from public;
revoke all on function public.get_christmas_gift(text) from public;
grant execute on function public.create_christmas_gift(text, text) to anon, authenticated;
grant execute on function public.create_card_gift(text, text, text) to anon, authenticated;
grant execute on function public.get_christmas_gift(text) to anon, authenticated;

-- ■ 확인: select count(*) filter (where keep_until < created_at + interval '31 days') as old_30,
--                count(*) filter (where keep_until > now() + interval '300 days') as new_1y from public.christmas_gifts;
