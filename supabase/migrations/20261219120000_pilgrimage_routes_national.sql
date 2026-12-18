-- 순례길에 지역·교구·거리·시간·지도 위치·출처·지나는 곳 칸 추가 (2026-12-19). 기존 값은 그대로 둡니다.
alter table public.pilgrimage_routes
  add column if not exists region text,
  add column if not exists diocese text,
  add column if not exists distance_km numeric,
  add column if not exists duration_text text,
  add column if not exists map_lat double precision,
  add column if not exists map_lng double precision,
  add column if not exists sources jsonb not null default '[]'::jsonb,
  add column if not exists waypoints jsonb not null default '[]'::jsonb;
