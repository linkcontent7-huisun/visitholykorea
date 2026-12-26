-- 3D 기도 트리의 봉헌초 (사장님 결정 2026-12-20, 기본안: 로그인 없이 · 기기 열쇠로 «내 초» 찾기)
-- 초는 켠 뒤 7일에 걸쳐 줄어들다 꺼진다. 다시 와서 «살피면» 하루 한 번 시간이 늘어난다(최대 켠 날부터 7일 치를 다시 채운 만큼).
-- 표는 직접 읽고 쓰지 못한다(RLS, 정책 없음) — 아래 함수로만. 운영 적용은 사장님 승낙 뒤.
-- 2026-12-27 고침: 처음 판은 tree_summary 가 아직 없는 prayer_tree_envelopes 를 먼저 읽어 «relation does not exist» 로 통째로 실패했다
--   (그래서 운영에 한 번도 적용되지 않았다). 봉투 표를 요약 함수보다 먼저 만든다. 내용은 그대로.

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

-- 기도 봉투: 편지지에 쓴 기도(200자)를 봉투에 넣어 트리에 건다. 기본은 비공개(트리에는 봉투 모양만, 본인만 읽음).
-- 공개를 켠 글만 다른 순례자가 읽는다. 본인이 지울 수 있고, 공개 글은 신고가 3번 쌓이면 자동으로 숨긴다.
create table if not exists public.prayer_tree_envelopes (
  id uuid primary key default gen_random_uuid(),
  tree text not null,
  owner_key text not null,
  display_name text not null check (char_length(display_name) between 1 and 12),
  body text not null check (char_length(body) between 2 and 200),
  is_public boolean not null default false,
  hidden boolean not null default false,
  reports int not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists prayer_tree_envelopes_tree_idx on public.prayer_tree_envelopes (tree, created_at desc);
alter table public.prayer_tree_envelopes enable row level security;

-- 트리 요약: 초 집계 + 최근 초 + 내 초 + 기도 봉투(트리에 걸린 모양, 내 봉투 글, 공개한 다른 순례자 글)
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
        order by lit_at desc) m), '[]'::jsonb),
    'envelopes', coalesce((select jsonb_agg(e) from (
        select id, display_name, (owner_key = p_key) as mine
        from prayer_tree_envelopes where tree = p_tree and not hidden
        order by created_at desc limit 200) e), '[]'::jsonb),
    'my_envelopes', coalesce((select jsonb_agg(m) from (
        select id, body, is_public, created_at
        from prayer_tree_envelopes where tree = p_tree and owner_key = p_key and not hidden
        order by created_at desc) m), '[]'::jsonb),
    'public_envelopes', coalesce((select jsonb_agg(q) from (
        select id, display_name, body, created_at
        from prayer_tree_envelopes where tree = p_tree and is_public and not hidden and owner_key <> p_key
        order by created_at desc limit 30) q), '[]'::jsonb));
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

create or replace function public.tree_envelope_add(p_tree text, p_key text, p_body text, p_name text, p_public boolean)
returns uuid language plpgsql security definer set search_path = public as $$
declare v_id uuid; v_body text := btrim(coalesce(p_body, ''));
begin
  if p_key is null or char_length(p_key) < 16 then raise exception 'bad_key'; end if;
  if char_length(v_body) < 2 or char_length(v_body) > 200 then raise exception 'bad_length'; end if;
  -- 연락처·주소·욕설 거르기(공개 여부와 무관하게 저장 자체를 막는다)
  if v_body ~* '(https?:|www\.|\.com|\.kr|@)' or v_body ~ '\d{2,4}[-. ]?\d{3,4}[-. ]?\d{4}'
     or v_body ~* '(시발|씨발|병신|개새끼|좆|지랄|fuck|shit)' then raise exception 'blocked_content'; end if;
  if (select count(*) from prayer_tree_envelopes where tree = p_tree and owner_key = p_key and created_at > now() - interval '1 day') >= 5 then
    raise exception 'daily_limit';
  end if;
  insert into prayer_tree_envelopes (tree, owner_key, display_name, body, is_public)
  values (p_tree, p_key, left(btrim(coalesce(nullif(p_name, ''), '순례자')), 12), v_body, coalesce(p_public, false)) returning id into v_id;
  return v_id;
end $$;

create or replace function public.tree_envelope_delete(p_tree text, p_key text, p_id uuid)
returns int language plpgsql security definer set search_path = public as $$
declare n int;
begin
  delete from prayer_tree_envelopes where id = p_id and tree = p_tree and owner_key = p_key;
  get diagnostics n = row_count; return n;
end $$;

create or replace function public.tree_envelope_report(p_id uuid)
returns void language sql security definer set search_path = public as $$
  update prayer_tree_envelopes set reports = reports + 1, hidden = (reports + 1 >= 3) where id = p_id and is_public;
$$;

grant execute on function public.tree_summary(text, text) to anon, authenticated;
grant execute on function public.tree_light(text, text, int, text) to anon, authenticated;
grant execute on function public.tree_extend(text, text) to anon, authenticated;
grant execute on function public.tree_envelope_add(text, text, text, text, boolean) to anon, authenticated;
grant execute on function public.tree_envelope_delete(text, text, uuid) to anon, authenticated;
grant execute on function public.tree_envelope_report(uuid) to anon, authenticated;
