import { useEffect, useRef } from 'react';
import * as maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url';
import { dioceseBounds, dioceseGeoJson, dioceseLabelPoints } from '@/features/map/lib/diocese-geo';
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
  diocese: string | null;
  onDioceseChange: (diocese: string | null) => void;
  /** 지도를 못 만들 때(그래픽 가속 없음 등) 옛 그림 지도로 돌아가게 알린다 */
  onFail?: () => void;
}

export function SearchResultsOsmMap({ diocese, onDioceseChange, onFail }: Props) {
  const { language } = useSettings();
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<maplibregl.Map | null>(null);
  const ready = useRef(false);
  const whenReady = useRef<Array<() => void>>([]);
  const cb = useRef<{
    onDioceseChange: (d: string | null) => void;
    diocese: string | null;
    onFail?: () => void;
  }>({ onDioceseChange, diocese, onFail });
  cb.current = { onDioceseChange, diocese, onFail };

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
        // 전국을 한 장으로 보여 주는 고정 지도 — 확대·이동은 없다(안내 글도 뜨지 않는다)
        scrollZoom: false,
        dragPan: false,
        doubleClickZoom: false,
        boxZoom: false,
        keyboard: false,
        touchZoomRotate: false,
      });
    } catch {
      cb.current.onFail?.();
      return;
    }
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
      m.on('click', 'dio-fill', (e: maplibregl.MapLayerMouseEvent) => {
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

  // 고른 교구 표시
  useEffect(() => {
    const m = map.current;
    if (!m) return;
    const apply = () => {
      m.setFilter('dio-sel', ['==', 'diocese', diocese ?? '']);
      // 교구를 누르면 그 교구로 확대, 선택을 풀면 전국으로 돌아간다(사장님 2026-12-19)
      const box = diocese ? dioceseBounds(diocese) : null;
      m.fitBounds(box ?? KOREA_VIEW, { padding: box ? 28 : 8, duration: 600, maxZoom: 11 });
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
