import { useEffect, useRef } from 'react';
import * as maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url';
import type { HolySite } from '@/shared/types/domain';
import { dioceseGeoJson, dioceseLabelPoints } from '@/features/map/lib/diocese-geo';
import { localizeRegionName } from '@/shared/i18n/domain-labels';
import { useSettings } from '@/shared/i18n/use-settings';

/**
 * 성지 찾기 지도 — 실제 지도(OpenStreetMap 데이터, OpenFreeMap 무료 타일) 위에
 * 15교구 경계와 성지 점을 올린다(사장님 2026-12-19: 구글 지도처럼 세련되게).
 * 키·결제 없음. 출처 표시(OpenFreeMap © OpenMapTiles, OpenStreetMap)는 지도 아래에 둔다.
 */
maplibregl.setWorkerUrl(workerUrl);

const LABEL_OFFSET: Record<string, [number, number]> = {
  서울: [26, -4],
  인천: [-30, 12],
  의정부: [4, -16],
  수원: [8, 16],
};

const STYLE_URL = 'https://tiles.openfreemap.org/styles/bright';
const KOREA_VIEW: [[number, number], [number, number]] = [
  [124.6, 33.0],
  [130.0, 38.7],
];

interface Props {
  sites: HolySite[];
  matchedIds: ReadonlySet<string>;
  hasActiveSearch: boolean;
  selectedId: string | null;
  onSelect?: (siteId: string) => void;
  diocese: string | null;
  onDioceseChange: (diocese: string | null) => void;
  /** 지도를 못 만들 때(그래픽 가속 없음 등) 옛 그림 지도로 돌아가게 알린다 */
  onFail?: () => void;
}

export function SearchResultsOsmMap({
  sites,
  matchedIds,
  hasActiveSearch,
  selectedId,
  onSelect,
  diocese,
  onDioceseChange,
  onFail,
}: Props) {
  const { language } = useSettings();
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<maplibregl.Map | null>(null);
  const ready = useRef(false);
  const whenReady = useRef<Array<() => void>>([]);
  const cb = useRef<{
    onSelect?: (id: string) => void;
    onDioceseChange: (d: string | null) => void;
    diocese: string | null;
    onFail?: () => void;
  }>({ onSelect, onDioceseChange, diocese, onFail });
  cb.current = { onSelect, onDioceseChange, diocese, onFail };

  // 지도는 한 번만 만든다
  useEffect(() => {
    if (!box.current) return;
    let m: maplibregl.Map;
    try {
      m = new maplibregl.Map({
        container: box.current,
        style: STYLE_URL,
        bounds: KOREA_VIEW,
        fitBoundsOptions: { padding: 8 },
        attributionControl: { compact: true },
        dragRotate: false,
        pitchWithRotate: false,
        cooperativeGestures: true,
      });
    } catch {
      cb.current.onFail?.();
      return;
    }
    m.touchZoomRotate.disableRotation();
    map.current = m;
    m.on('error', () => {
      if (!ready.current) cb.current.onFail?.();
    });
    const labels: maplibregl.Marker[] = [];
    m.on('load', () => {
      // 전국을 한눈에 보는 지도라 길·철도·건물·글자는 숨기고 바다·땅·산·강만 남긴다(깔끔하게).
      // 교구 이름은 우리가 직접 한글로 올린다.
      for (const layer of m.getStyle().layers) {
        if (
          layer.type === 'symbol' ||
          /^(tunnel|highway|bridge|railway|aeroway|ferry|road|building)/.test(layer.id)
        ) {
          m.setLayoutProperty(layer.id, 'visibility', 'none');
        }
      }
      // 구글 지도 느낌: 연한 초록 땅, 옅은 하늘색 바다
      const paint = (id: string, prop: string, color: string) => {
        if (m.getLayer(id)) m.setPaintProperty(id, prop as 'fill-color', color);
      };
      paint('background', 'background-color', '#E8F1E0');
      paint('water', 'fill-color', '#A8D3EE');
      paint('landcover-wood', 'fill-color', '#D3E6C6');
      paint('landcover-grass', 'fill-color', '#DCEBD0');
      paint('park', 'fill-color', '#D3E6C6');
      m.addSource('dioceses', { type: 'geojson', data: dioceseGeoJson() });
      m.addLayer({
        id: 'dio-fill',
        type: 'fill',
        source: 'dioceses',
        paint: { 'fill-color': '#4a6fa5', 'fill-opacity': 0.06 },
      });
      m.addLayer({
        id: 'dio-sel',
        type: 'fill',
        source: 'dioceses',
        filter: ['==', 'diocese', ''],
        paint: { 'fill-color': '#1e3a8a', 'fill-opacity': 0.2 },
      });
      m.addLayer({
        id: 'dio-line',
        type: 'line',
        source: 'dioceses',
        paint: { 'line-color': '#4a6fa5', 'line-width': 1.2, 'line-dasharray': [3, 2] },
      });
      m.addSource('sites', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
      m.addLayer({
        id: 'site-dots',
        type: 'circle',
        source: 'sites',
        paint: {
          'circle-radius': ['case', ['==', ['get', 'state'], 'matched'], 6, 4.5],
          'circle-color': [
            'match',
            ['get', 'state'],
            'matched',
            '#1e3a8a',
            'sel',
            '#e8710a',
            '#ffffff',
          ],
          'circle-stroke-color': '#1e3a8a',
          'circle-stroke-width': ['case', ['==', ['get', 'state'], 'unmatched'], 0.8, 1.4],
          'circle-opacity': ['case', ['==', ['get', 'state'], 'unmatched'], 0.45, 1],
        },
      });
      for (const p of dioceseLabelPoints()) {
        const el = document.createElement('div');
        el.dataset.diocese = p.diocese;
        el.className = 'osm-dio-label';
        el.style.cssText =
          'font:700 13px/1 system-ui,sans-serif;color:#1e3a8a;text-shadow:0 0 3px #fff,0 0 3px #fff,0 0 3px #fff;cursor:pointer;padding:4px;white-space:nowrap';
        // 서울처럼 작은 교구도 이름을 눌러 고를 수 있게 한다
        el.addEventListener('click', (ev) => {
          ev.stopPropagation();
          cb.current.onDioceseChange(cb.current.diocese === p.diocese ? null : p.diocese);
        });
        labels.push(
          new maplibregl.Marker({ element: el, offset: LABEL_OFFSET[p.diocese] ?? [0, 0] })
            .setLngLat(p.lngLat)
            .addTo(m),
        );
      }
      // 점이 빽빽한 곳(서울 등)에서는 점이 교구 클릭을 가로채지 않게 한다 —
      // 검색에 맞는(matched) 점을 정확히 눌렀을 때만 점을 고르고, 그 밖은 교구를 고른다.
      const hitMatched = (point: maplibregl.PointLike) =>
        m
          .queryRenderedFeatures(point, { layers: ['site-dots'] })
          .find((f) => f.properties?.state === 'matched');
      m.on('click', 'dio-fill', (e: maplibregl.MapLayerMouseEvent) => {
        const hit = hitMatched(e.point);
        if (hit) {
          cb.current.onSelect?.(hit.properties?.id as string);
          return;
        }
        const d = e.features?.[0]?.properties?.diocese as string | undefined;
        if (!d) return;
        cb.current.onDioceseChange(cb.current.diocese === d ? null : d);
      });
      m.on('mouseenter', 'dio-fill', () => (m.getCanvas().style.cursor = 'pointer'));
      m.on('mouseleave', 'dio-fill', () => (m.getCanvas().style.cursor = ''));
      ready.current = true;
      whenReady.current.splice(0).forEach((fn) => fn());
    });
    return () => {
      labels.forEach((l) => l.remove());
      m.remove();
      map.current = null;
      ready.current = false;
    };
  }, []);

  // 점 갱신
  useEffect(() => {
    const m = map.current;
    if (!m) return;
    const apply = () => {
      const src = m.getSource('sites') as maplibregl.GeoJSONSource | undefined;
      src?.setData({
        type: 'FeatureCollection',
        features: sites
          .filter((s) => s.coordinates.lat != null && s.coordinates.lng != null)
          .map((s) => ({
            type: 'Feature' as const,
            properties: {
              id: s.id,
              state:
                s.id === selectedId
                  ? 'sel'
                  : !hasActiveSearch
                    ? 'default'
                    : matchedIds.has(s.id)
                      ? 'matched'
                      : 'unmatched',
            },
            geometry: {
              type: 'Point' as const,
              coordinates: [s.coordinates.lng, s.coordinates.lat],
            },
          })),
      });
    };
    if (ready.current) apply();
    else whenReady.current.push(apply);
  }, [sites, matchedIds, hasActiveSearch, selectedId]);

  // 고른 교구 표시
  useEffect(() => {
    const m = map.current;
    if (!m) return;
    const apply = () => {
      m.setFilter('dio-sel', ['==', 'diocese', diocese ?? '']);
      for (const el of document.querySelectorAll<HTMLElement>('.osm-dio-label')) {
        el.textContent = localizeRegionName(el.dataset.diocese ?? '', language);
        el.style.opacity = !diocese || el.dataset.diocese === diocese ? '1' : '0.45';
      }
    };
    if (ready.current) apply();
    else whenReady.current.push(apply);
  }, [diocese, language]);

  return (
    <div className="overflow-hidden rounded-lg border border-app-border">
      <div ref={box} className="h-[620px] w-full" />
    </div>
  );
}
