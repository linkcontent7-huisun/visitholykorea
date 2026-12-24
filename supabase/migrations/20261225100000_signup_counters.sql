-- 가입 길 숫자 — «가입 창 열림 · 소셜 단추 누름 · 이메일 가입 시도 · 이메일 가입 성공»을 언어별로 센다 (사장님 승낙 2026-12-24).
-- 20261224120000_create_daily_counters.sql 위에 쌓는다: 허용 이름만 넓힌다. 개인정보 없음(날짜·이름·언어만).
-- 이름 모양: 'signup_open:en' 처럼 «사건:언어». 사건 4개 × 언어 6개만 받는다.
-- 운영 적용은 사장님이 SQL 편집기에서 실행한다. 적용 전에도 앱은 정상 동작한다(숫자만 안 쌓임).

alter table public.daily_counters drop constraint if exists daily_counters_key_check;
alter table public.daily_counters add constraint daily_counters_key_check
  check (
    key in ('visit', 'christmas_card')
    or key ~ '^(signup_open|signup_social|signup_email|signup_done):(ko|en|es|fr|pt|it)$'
  );

create or replace function public.bump_counter(p_key text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if p_key not in ('visit', 'christmas_card')
     and p_key !~ '^(signup_open|signup_social|signup_email|signup_done):(ko|en|es|fr|pt|it)$' then
    raise exception 'bad_key';
  end if;
  insert into daily_counters (day, key, n)
  values ((now() at time zone 'Asia/Seoul')::date, p_key, 1)
  on conflict (day, key) do update set n = daily_counters.n + 1;
end $$;

-- ■ 확인:
--   select key, sum(n) from public.daily_counters where key like 'signup_%' group by key order by key;
