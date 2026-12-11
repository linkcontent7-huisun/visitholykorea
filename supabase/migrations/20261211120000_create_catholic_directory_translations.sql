-- 본당 안내(directory_public) 번역 표 (2026-12-11 사장님 결정, 개발클로드)
--
-- 왜: 외국어 화면에서 본당·공소·피정의 집 카드의 설명(189곳)·미사 시간(175곳)·주보성인(31곳)이
--     번역 표가 없어 모든 언어에서 한국어로 나왔다(2026-12-11 운영 REST 조회).
-- 무엇: holy_site_translations · pilgrimage_route_translations 와 같은 모양의 번역 표.
--       원문은 catholic_directory 에 그대로 두고 여기엔 번역만 쌓는다. 없으면 앱은 한국어로 떨어진다
--       (src/features/directory/lib/directory-translation.ts).
-- 실행: 운영 DB 에는 팀장이 사장님 승낙 뒤 실행한다. 표·칸 이름은 번역클로드의 INSERT 파일과 맞춰 두었다
--       — 바꾸면 그 파일도 같이 고쳐야 한다.

create table if not exists public.catholic_directory_translations (
  id uuid primary key default gen_random_uuid(),
  directory_id uuid not null references public.catholic_directory(id) on delete cascade,
  language text not null check (language in ('en', 'es', 'fr', 'pt', 'it')),

  description text,
  mass_times text,
  patron text,

  translation_status text not null default 'machine'
    check (translation_status in ('machine', 'reviewed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  unique (directory_id, language)
);

create index if not exists catholic_directory_translations_lang_idx
  on public.catholic_directory_translations (language);

alter table public.catholic_directory_translations enable row level security;

-- 원문이 공개 뷰(directory_public)에 있는 정보만 번역하므로 읽기는 누구나, 쓰기는 서비스 키만
drop policy if exists "directory_translations_public_read" on public.catholic_directory_translations;
create policy "directory_translations_public_read" on public.catholic_directory_translations
  for select using (true);
