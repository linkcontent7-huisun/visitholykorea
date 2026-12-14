-- 가톨릭 성지 소식 (사장님 결정 2026-12-14)
-- 매일 오는 「가톨릭 성지 소식」을 팀장이 원문까지 확인해 넣고, 사장님 승낙(주 2회 묶음)을 받은 것만 공개한다.
-- 쓰임: ① 홈 첫 화면 팝업(새로 올라온 소식 · 눈여겨볼 일정) ② 미카엘 답변의 참고 자료. 지우지 않고 쌓는다.
-- 저작권: 본문을 옮기지 않는다 — 우리 말로 쓴 요약(400자 이내)과 원문 링크·출처만.

create table if not exists public.shrine_news (
  id uuid primary key default gen_random_uuid(),
  -- news = 새로 올라온 소식, schedule = 눈여겨볼 일정(행사·피정·미사처럼 날짜가 있는 것)
  kind text not null check (kind in ('news', 'schedule')),
  title text not null check (char_length(title) between 2 and 120),
  summary text not null check (char_length(summary) between 10 and 400),
  source_name text not null,              -- 예: 한국천주교주교회의, 가톨릭평화신문
  source_url text not null unique,        -- 원문 주소(같은 소식이 두 번 들어가지 않게)
  published_on date,                      -- 원문 날짜
  event_start date,                       -- 일정 시작일(있으면)
  event_end date,                         -- 일정 끝날(있으면)
  site_id uuid references public.holy_sites (id) on delete set null, -- 관련 성지(있으면)
  status text not null default 'draft' check (status in ('draft', 'published', 'hidden')),
  verified_at timestamptz,                -- 팀장이 원문을 열어 확인한 때
  created_at timestamptz not null default now()
);

create index if not exists shrine_news_published_idx
  on public.shrine_news (status, published_on desc);
create index if not exists shrine_news_site_idx on public.shrine_news (site_id);

alter table public.shrine_news enable row level security;

-- 누구나 공개된 것만 읽는다. 관리자는 초안까지 본다.
drop policy if exists shrine_news_select on public.shrine_news;
create policy shrine_news_select on public.shrine_news
  for select using (status = 'published' or public.admin_role() = 'admin');

-- 쓰기·고치기·지우기는 관리자만(평소에는 사장님이 SQL 편집기에서 넣는다)
drop policy if exists shrine_news_admin_write on public.shrine_news;
create policy shrine_news_admin_write on public.shrine_news
  for all using (public.admin_role() = 'admin') with check (public.admin_role() = 'admin');

grant select on public.shrine_news to anon, authenticated;
