-- 새해 카드 + «새 성지 소식 받기»(수신 동의) + 카드에서 온 가입 숫자 (2026-12-27 사장님: «그렇게 만들어», «1월부터는 새해카드로»)
-- 20261223(성탄 선물) · 20261224(하루 숫자) · 20261225(가입 길 숫자) 위에 쌓는다. 앞의 것은 지우거나 바꾸지 않는다(허용 이름만 넓힌다).
-- 운영 적용은 사장님 승낙 뒤 SQL 편집기에서 실행한다. 적용 전에도 앱은 정상:
--   · 새해 카드는 예전 함수(create_christmas_gift)로 만들어진다(숫자만 «성탄 카드»로 세어짐)
--   · 소식 받기 칸은 news_signup_ready() 가 없으니 화면에 아예 뜨지 않는다
--
-- 개인정보 원칙
--   · 카드에 적은 이름·기도는 소식 명단에 절대 넣지 않는다(카드를 보내려고 적은 정보 = 다른 목적).
--   · 소식 명단(news_subscribers)에는 «광고성 정보 수신에 직접 체크한 사람»만 들어간다(정보통신망법 제50조 제1항 사전 동의).
--     담는 것: 이메일 · 화면 언어 · 어디서 신청했는지(성탄/새해 카드) · 동의 시각 · 그때 보인 동의 문구.
--   · 수신 거부는 로그인 없이 이메일만으로(제50조 제5항). 거부하면 줄을 바로 지운다(보관 이유가 없어진다).
--   · 표는 직접 읽고 쓰지 못한다(RLS, 정책 없음) — 아래 함수로만. 목록을 돌려주는 공개 함수는 없다.

-- 1) 하루 숫자 허용 이름 넓히기 ------------------------------------------------------------
--   newyear_card    새해 카드를 만든 수
--   card_join_open  카드 화면의 «가입하고 …» 단추를 누른 수
--   card_join_done  그 단추로 가입 창에 가서 이메일 가입까지 끝낸 수(간편 로그인 가입은 밖에서 끝나 못 셈)
--   news_consent    소식 받기에 새로 동의한 수
--   news_unsub      소식 받기를 끊은 수
alter table public.daily_counters drop constraint if exists daily_counters_key_check;
alter table public.daily_counters add constraint daily_counters_key_check
  check (
    key in ('visit', 'christmas_card', 'newyear_card', 'card_join_open', 'card_join_done', 'news_consent', 'news_unsub')
    or key ~ '^(signup_open|signup_social|signup_email|signup_done):(ko|en|es|fr|pt|it)$'
  );

create or replace function public.bump_counter(p_key text)
returns void language plpgsql security definer set search_path = public as $$
begin
  -- 브라우저가 직접 올릴 수 있는 이름만. 카드 수·동의 수는 아래 함수가 안에서 올린다(밖에서 부풀리지 못하게).
  if p_key not in ('visit', 'christmas_card', 'card_join_open', 'card_join_done')
     and p_key !~ '^(signup_open|signup_social|signup_email|signup_done):(ko|en|es|fr|pt|it)$' then
    raise exception 'bad_key';
  end if;
  insert into daily_counters (day, key, n)
  values ((now() at time zone 'Asia/Seoul')::date, p_key, 1)
  on conflict (day, key) do update set n = daily_counters.n + 1;
end $$;

-- 안에서만 쓰는 숫자 올리기(새해 카드·동의 수). 브라우저에는 권한을 주지 않는다.
create or replace function public.bump_counter_internal(p_key text)
returns void language sql security definer set search_path = public as $$
  insert into daily_counters (day, key, n)
  values ((now() at time zone 'Asia/Seoul')::date, p_key, 1)
  on conflict (day, key) do update set n = daily_counters.n + 1;
$$;
revoke all on function public.bump_counter_internal(text) from public, anon, authenticated;

-- 2) 계절 카드 만들기(성탄·새해 같은 표, 숫자는 따로) ------------------------------------------
-- 성탄 카드 함수(create_christmas_gift)는 그대로 둔다(80자) — 이미 배포된 앱이 부른다.
-- 새해 인사카드는 기도를 150자까지 받는다(사장님 2026-12-27 «150자»). 같은 표라 표의 글자 수 제한만 150 으로 넓힌다.
alter table public.christmas_gifts drop constraint if exists christmas_gifts_prayer_check;
alter table public.christmas_gifts add constraint christmas_gifts_prayer_check
  check (char_length(prayer) between 1 and 150);

create or replace function public.create_card_gift(p_kind text, p_name text, p_prayer text)
returns text language plpgsql security definer set search_path = public as $$
declare
  v_code text;
  v_try int := 0;
begin
  if p_kind not in ('christmas', 'newyear') then
    raise exception 'bad_kind';
  end if;
  -- 성탄 80자, 새해 150자
  if p_prayer is null or char_length(btrim(p_prayer)) < 1
     or char_length(p_prayer) > (case when p_kind = 'newyear' then 150 else 80 end) then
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
      perform public.bump_counter_internal(case when p_kind = 'newyear' then 'newyear_card' else 'christmas_card' end);
      return v_code;
    exception when unique_violation then
      v_try := v_try + 1;
      if v_try > 5 then raise exception 'code_busy'; end if;
    end;
  end loop;
end $$;

-- 홈 버튼 숫자(새해 카드). 관리자이거나 공개 스위치(show_card_count)가 켜졌을 때만, 아니면 null.
create or replace function public.get_season_card_total(p_key text)
returns bigint language sql security definer set search_path = public stable as $$
  select case
    when p_key not in ('christmas_card', 'newyear_card') then null
    when public.admin_role() in ('admin', 'editor')
      or coalesce((select value from app_flags where key = 'show_card_count'), false)
    then coalesce((select sum(n) from daily_counters where key = p_key), 0)
    else null end;
$$;

-- 3) 새 성지 소식 받기(수신 동의 명단) --------------------------------------------------------
create table if not exists public.news_subscribers (
  email text primary key check (email = lower(email) and char_length(email) <= 254),
  language text not null check (language in ('ko', 'en', 'es', 'fr', 'pt', 'it')),
  source text not null check (source in ('christmas', 'newyear')),
  channel text not null default 'email' check (channel = 'email'),
  consent_at timestamptz not null default now(),
  -- 동의할 때 화면에 보인 문구 그대로(나중에 «무엇에 동의했는가»를 보일 수 있게). 500자까지.
  consent_text text not null check (char_length(consent_text) between 10 and 500)
);
alter table public.news_subscribers enable row level security;

-- 앱이 «신청 칸을 띄워도 되는가»를 묻는다(이 SQL 이 적용됐는가)
create or replace function public.news_signup_ready()
returns boolean language sql stable as $$ select true $$;

-- 신청: 체크(p_consent = true)가 없으면 받지 않는다. 같은 이메일이 다시 신청하면 동의 시각·문구·언어를 새로 적는다.
-- 돌려주는 값: 동의 처리 시각(화면에 «처리 결과»로 보여 준다)
create or replace function public.subscribe_news(
  p_email text, p_language text, p_source text, p_consent boolean, p_consent_text text
)
returns timestamptz language plpgsql security definer set search_path = public as $$
declare
  v_email text := lower(btrim(coalesce(p_email, '')));
  v_new boolean;
  v_at timestamptz := now();
begin
  if p_consent is not true then
    raise exception 'no_consent';
  end if;
  if char_length(v_email) > 254 or v_email !~ '^[^\s@<>()\[\]\\,;:"]{1,64}@[^\s@<>()\[\]\\,;:"]+\.[a-z]{2,}$' then
    raise exception 'bad_email';
  end if;
  if p_language not in ('ko', 'en', 'es', 'fr', 'pt', 'it') or p_source not in ('christmas', 'newyear') then
    raise exception 'bad_input';
  end if;
  -- 한꺼번에 너무 많이 넣는 것을 막는다(1분에 30건)
  if (select count(*) from news_subscribers where consent_at > now() - interval '1 minute') >= 30 then
    raise exception 'busy';
  end if;
  v_new := not exists (select 1 from news_subscribers where email = v_email);
  insert into news_subscribers (email, language, source, consent_at, consent_text)
  values (v_email, p_language, p_source, v_at, left(btrim(coalesce(p_consent_text, '')), 500))
  on conflict (email) do update
    set language = excluded.language, consent_at = excluded.consent_at, consent_text = excluded.consent_text;
  if v_new then
    perform public.bump_counter_internal('news_consent');
  end if;
  return v_at;
end $$;

-- 수신 거부: 이메일만으로(로그인·인증 없음). 명단에 없어도 오류 없이 끝난다(남의 신청 여부를 떠볼 수 없게).
create or replace function public.unsubscribe_news(p_email text)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_n int;
begin
  delete from news_subscribers where email = lower(btrim(coalesce(p_email, '')));
  get diagnostics v_n = row_count;
  if v_n > 0 then
    perform public.bump_counter_internal('news_unsub');
  end if;
end $$;

revoke all on function public.create_card_gift(text, text, text) from public;
revoke all on function public.get_season_card_total(text) from public;
revoke all on function public.news_signup_ready() from public;
revoke all on function public.subscribe_news(text, text, text, boolean, text) from public;
revoke all on function public.unsubscribe_news(text) from public;
grant execute on function public.create_card_gift(text, text, text) to anon, authenticated;
grant execute on function public.get_season_card_total(text) to anon, authenticated;
grant execute on function public.news_signup_ready() to anon, authenticated;
grant execute on function public.subscribe_news(text, text, text, boolean, text) to anon, authenticated;
grant execute on function public.unsubscribe_news(text) to anon, authenticated;

-- ■ 확인:
--   select key, sum(n) from public.daily_counters
--    where key in ('newyear_card','card_join_open','card_join_done','news_consent','news_unsub') group by key;
--   select count(*) from public.news_subscribers;            -- 지금 소식 받는 사람 수
-- ■ 소식을 보낼 때(관리자, SQL 편집기): 메일 제목 앞에 «(광고)», 본문에 보내는 곳·연락처·수신 거부 방법을 넣는다.
--   select email, language from public.news_subscribers order by consent_at;
