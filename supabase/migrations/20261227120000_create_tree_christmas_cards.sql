-- 성탄 카드 기도 봉투 (사장님 결정 2026-12-27)
-- 12/23~26 성탄 카드(christmas_gifts)로 보낸 기도 가운데 사장님이 고른 것만 명동·대흥동 3D 성당 앞 트리에 봉투로 건다.
-- · 기도 글만 담는다. 보낸 사람 이름·링크 코드·받는 사람은 담지 않는다(받는 분 이름은 넣기 전에 첫 글자만 남기고 가린다).
-- · christmas_gifts 는 30일 뒤 지워지므로 고른 글은 이 표에 따로 옮겨 적는다(원본 행을 가리키지 않는다).
-- · 2027-01-22 23:59:59 (한국 시각)이 지나면 함수가 아무것도 돌려주지 않는다 — 3D 앱도 같은 날짜로 한 번 더 막는다.
-- · 표는 직접 읽고 쓰지 못한다(RLS, 정책 없음). 읽기는 아래 함수로만, 넣기·빼기는 SQL 편집기(관리자)에서만.
-- 운영 적용은 사장님 승낙 뒤. 고른 글 넣기 SQL 은 저장소 밖(프로젝트 파일)에 둔다 — 공개 저장소에 기도 글을 남기지 않기 위해서다.

create table if not exists public.tree_christmas_cards (
  id integer generated always as identity primary key,
  tree text not null default 'myeongdong',
  body text not null check (char_length(btrim(body)) between 1 and 200),
  show_until timestamptz not null default '2027-01-22 23:59:59+09',
  created_at timestamptz not null default now()
);
alter table public.tree_christmas_cards enable row level security;

create or replace function public.get_tree_christmas_cards(p_tree text)
returns table (id integer, body text) language sql security definer set search_path = public stable as $$
  select c.id, c.body from tree_christmas_cards c
  where c.tree = p_tree and now() <= c.show_until
  order by c.id
  limit 120;
$$;

revoke all on function public.get_tree_christmas_cards(text) from public;
grant execute on function public.get_tree_christmas_cards(text) to anon, authenticated;

-- ■ 확인: select count(*) from public.tree_christmas_cards;
-- ■ 글 하나 빼기: delete from public.tree_christmas_cards where id = <번호>;
-- ■ 일찍 내리기: update public.tree_christmas_cards set show_until = now();
