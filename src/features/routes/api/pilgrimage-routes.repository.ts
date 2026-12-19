/**
 * pilgrimage_routes 테이블 접근 계층.
 *
 * 코스는 "박해 사건·인물의 이야기 순서"로 성지를 꿴 것이다 — 지리 순서가 아니다.
 * 성지 상세는 holy_sites 를 그대로 참조하므로, 여기서는 순서와 코스별 의미(note)만 다룬다.
 */

import { supabase } from '@/shared/api/supabase';
import type {
  PilgrimageRouteRow,
  PilgrimageRouteSiteRow,
  PilgrimageRouteTranslationRow,
  PilgrimageRouteSiteTranslationRow,
  HolySiteRow,
} from '@/shared/types/database';
import type { PilgrimageRoute, PilgrimageRouteStop } from '@/shared/types/domain';
import { toHolySite } from '@/features/sites/api/holy-sites.repository';
import type { RouteTranslation } from '../lib/translated-route';
import { parseRouteSources, parseRouteWaypoints } from '../lib/route-extras';

function toRoute(row: PilgrimageRouteRow, stopCount?: number): PilgrimageRoute {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    subtitle: row.subtitle,
    description: row.description,
    stopCount: stopCount ?? null,
    region: row.region ?? null,
    diocese: row.diocese ?? null,
    distanceKm: row.distance_km ?? null,
    durationText: row.duration_text ?? null,
    mapLat: row.map_lat ?? null,
    mapLng: row.map_lng ?? null,
    sources: parseRouteSources(row.sources),
    waypoints: parseRouteWaypoints(row.waypoints),
  };
}

/** 코스 목록. sort_order 순. */
export async function fetchRoutes(): Promise<PilgrimageRoute[]> {
  const { data, error } = await supabase
    .from('pilgrimage_routes')
    .select('*, pilgrimage_route_sites(position)')
    .order('sort_order');
  if (error) throw new Error(`코스 목록 조회 실패: ${error.message}`);
  return (data ?? []).map((row) => {
    const { pilgrimage_route_sites: stops, ...route } = row as PilgrimageRouteRow & {
      pilgrimage_route_sites: { position: number }[];
    };
    return toRoute(route, stops?.length ?? 0);
  });
}

/** 코스 하나 + 경유지(성지 포함)를 순서대로. */
export async function fetchRouteBySlug(
  slug: string,
): Promise<{ route: PilgrimageRoute; stops: PilgrimageRouteStop[] } | null> {
  const { data: routeRow, error: routeError } = await supabase
    .from('pilgrimage_routes')
    .select('*')
    .eq('slug', slug)
    .maybeSingle();
  if (routeError) throw new Error(`코스 조회 실패: ${routeError.message}`);
  if (!routeRow) return null;

  const { data: stopRows, error: stopsError } = await supabase
    .from('pilgrimage_route_sites')
    .select('*, holy_sites(*)')
    .eq('route_id', (routeRow as PilgrimageRouteRow).id)
    .order('position');
  if (stopsError) throw new Error(`코스 경유지 조회 실패: ${stopsError.message}`);

  const stops: PilgrimageRouteStop[] = (stopRows ?? []).map((row) => {
    const r = row as PilgrimageRouteSiteRow & { holy_sites: HolySiteRow };
    return {
      position: r.position,
      note: r.note,
      site: toHolySite(r.holy_sites),
    };
  });

  return { route: toRoute(routeRow as PilgrimageRouteRow, stops.length), stops };
}

/** 코스 상세 1곳의 언어별 번역 전문(제목·부제·설명). 상세 화면이 폴백 순서대로 겹쳐 쓴다. */
export async function fetchRouteTranslations(
  routeId: string,
  languages: string[],
): Promise<Partial<Record<string, RouteTranslation>>> {
  if (languages.length === 0) return {};

  const { data, error } = await supabase
    .from('pilgrimage_route_translations')
    .select('language, title, subtitle, description')
    .eq('route_id', routeId)
    .in('language', languages);

  if (error) {
    console.error('fetchRouteTranslations error:', error);
    return {};
  }

  const byLanguage: Partial<Record<string, RouteTranslation>> = {};
  for (const row of (data ?? []) as Pick<
    PilgrimageRouteTranslationRow,
    'language' | 'title' | 'subtitle' | 'description'
  >[]) {
    byLanguage[row.language] = {
      title: row.title,
      subtitle: row.subtitle,
      description: row.description,
    };
  }
  return byLanguage;
}

/**
 * 목록 카드용 — 여러 코스의 제목·부제·설명을 한 번에 번역해 온다.
 * languages 는 우선순위 순서(요청 언어 → 폴백)로 넘기고, 칸마다 그 순서로 첫 값을 채택한다.
 */
export async function fetchRouteListTranslations(
  routeIds: string[] | null,
  languages: string[],
): Promise<Record<string, RouteTranslation>> {
  if ((routeIds && routeIds.length === 0) || languages.length === 0) return {};

  // routeIds 가 null 이면 그 언어의 코스 전부(11개 × 2개 언어)
  const base = supabase
    .from('pilgrimage_route_translations')
    .select('route_id, language, title, subtitle, description')
    .in('language', languages);
  const { data, error } = await (routeIds ? base.in('route_id', routeIds) : base);

  if (error) {
    console.warn('fetchRouteListTranslations skipped:', error.message);
    return {};
  }

  type Field = 'title' | 'subtitle' | 'description';
  const priority = new Map(languages.map((lang, i) => [lang, i]));
  const best = new Map<string, { value: RouteTranslation; rank: Record<Field, number> }>();

  for (const row of (data ?? []) as PilgrimageRouteTranslationRow[]) {
    const rank = priority.get(row.language) ?? Number.MAX_SAFE_INTEGER;
    const current = best.get(row.route_id) ?? {
      value: { title: null, subtitle: null, description: null },
      rank: {
        title: Number.MAX_SAFE_INTEGER,
        subtitle: Number.MAX_SAFE_INTEGER,
        description: Number.MAX_SAFE_INTEGER,
      },
    };
    (['title', 'subtitle', 'description'] as Field[]).forEach((field) => {
      const value = (row[field] ?? '').trim() || null;
      if (value && rank < current.rank[field]) {
        current.value[field] = value;
        current.rank[field] = rank;
      }
    });
    best.set(row.route_id, current);
  }

  return Object.fromEntries([...best.entries()].map(([id, v]) => [id, v.value]));
}

/**
 * 한 코스의 경유지 메모(note) 번역을 site_id 기준으로 받아 온다.
 * languages 우선순위 순서로 칸마다 첫 값을 채택한다.
 */
export async function fetchRouteStopTranslations(
  routeId: string,
  languages: string[],
): Promise<Record<string, string>> {
  if (languages.length === 0) return {};

  const { data, error } = await supabase
    .from('pilgrimage_route_site_translations')
    .select('site_id, language, note')
    .eq('route_id', routeId)
    .in('language', languages);

  if (error) {
    console.warn('fetchRouteStopTranslations skipped:', error.message);
    return {};
  }

  const priority = new Map(languages.map((lang, i) => [lang, i]));
  const best = new Map<string, { note: string; rank: number }>();

  for (const row of (data ?? []) as Pick<
    PilgrimageRouteSiteTranslationRow,
    'site_id' | 'language' | 'note'
  >[]) {
    const rank = priority.get(row.language) ?? Number.MAX_SAFE_INTEGER;
    const note = (row.note ?? '').trim();
    const current = best.get(row.site_id);
    if (note && (!current || rank < current.rank)) {
      best.set(row.site_id, { note, rank });
    }
  }

  return Object.fromEntries([...best.entries()].map(([id, v]) => [id, v.note]));
}

/** 지도에 선을 긋기 위한 순서 있는 좌표. 이름은 «출발·도착» 표시에 쓴다. */
export interface RoutePathPoint {
  lat: number;
  lng: number;
  name: string;
}

/**
 * 순례길마다 «어디서 출발해 어디를 거치는지» 좌표 줄(2026-12-19 사장님).
 * 1순위: 코스에 묶인 성지(pilgrimage_route_sites, 순서대로). 2순위: 경유지 중 성지와 이어진 것(waypoints.siteId).
 * 좌표가 2곳 미만이면 그 길은 선을 못 긋는다(마크만 보인다).
 */
export async function fetchRoutePaths(
  routes: PilgrimageRoute[],
): Promise<Record<string, RoutePathPoint[]>> {
  const { data, error } = await supabase
    .from('pilgrimage_route_sites')
    .select('route_id, position, holy_sites(name, lat, lng)')
    .order('position');
  if (error) throw new Error(`코스 경로 조회 실패: ${error.message}`);
  const out: Record<string, RoutePathPoint[]> = {};
  for (const row of (data ?? []) as unknown as Array<{
    route_id: string;
    holy_sites: { name: string; lat: number | null; lng: number | null } | null;
  }>) {
    const h = row.holy_sites;
    if (!h || h.lat == null || h.lng == null) continue;
    (out[row.route_id] ??= []).push({ lat: h.lat, lng: h.lng, name: h.name });
  }
  const ids = new Set<string>();
  for (const r of routes) {
    if ((out[r.id]?.length ?? 0) >= 2) continue;
    for (const w of r.waypoints ?? []) if (w.siteId) ids.add(w.siteId);
  }
  if (ids.size > 0) {
    const { data: sites, error: e2 } = await supabase
      .from('holy_sites')
      .select('id, name, lat, lng')
      .in('id', [...ids]);
    if (e2) throw new Error(`경유지 좌표 조회 실패: ${e2.message}`);
    const byId = new Map(
      (
        (sites ?? []) as Array<{ id: string; name: string; lat: number | null; lng: number | null }>
      ).map((x) => [x.id, x]),
    );
    for (const r of routes) {
      if ((out[r.id]?.length ?? 0) >= 2) continue;
      const pts: RoutePathPoint[] = [];
      for (const w of r.waypoints ?? []) {
        const x = w.siteId ? byId.get(w.siteId) : undefined;
        if (x && x.lat != null && x.lng != null) pts.push({ lat: x.lat, lng: x.lng, name: w.name });
      }
      if (pts.length >= 2) out[r.id] = pts;
    }
  }
  return out;
}
