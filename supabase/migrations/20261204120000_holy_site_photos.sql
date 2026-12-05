-- 성지 「사진 모음」 (사장님 2026-12-04): 성지마다 사진 여러 장 + 사진별 장소 이름.
-- 대표 사진(holy_sites.image_url)은 그대로 두고, 그 밖의 사진을 여기에 모은다.
-- 상세 화면은 행이 있으면 「대표 사진 + 이 사진들」을 모아 보여 주고, 없으면 예전처럼 대표 사진 한 장.
-- 파일은 기존 공개 버킷 site-photos 의 gallery/<site_id>/ 아래에 둔다(쓰기 정책은 이미 운영자만).

create table if not exists public.holy_site_photos (
  id uuid primary key default gen_random_uuid(),
  site_id uuid not null references public.holy_sites(id) on delete cascade,
  image_url text not null,
  -- 목록에서 고른 장소(entrance·interior·altar …). 화면이 6개 언어로 바꿔 보여 준다
  place_key text,
  -- 목록에 없을 때 직접 쓴 장소 이름(한국어). place_key 보다 뒤
  place_label text,
  image_source text,
  image_license text,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists holy_site_photos_site_idx on public.holy_site_photos (site_id, sort_order);

alter table public.holy_site_photos enable row level security;

drop policy if exists "holy_site_photos_read_all" on public.holy_site_photos;
create policy "holy_site_photos_read_all" on public.holy_site_photos
  for select using (true);

drop policy if exists "holy_site_photos_write_editor" on public.holy_site_photos;
create policy "holy_site_photos_write_editor" on public.holy_site_photos
  for all to authenticated
  using (public.is_editor())
  with check (public.is_editor());

grant select on public.holy_site_photos to anon, authenticated;
grant insert, update, delete on public.holy_site_photos to authenticated;
