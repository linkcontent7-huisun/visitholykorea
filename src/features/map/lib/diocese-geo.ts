import shapes from '../data/diocese-shapes.json';
import { KOREA_BOUNDS, MAP_ASPECT } from './projection';

/**
 * 교구 판(그림 좌표 SVG 경로)을 실제 위경도 다각형(GeoJSON)으로 되돌린다.
 * `projectToMap` 의 식을 거꾸로 푼 것 — 그림 크기는 가로 1000(DioceseLayer·NationalMap 과 같다).
 */
const W = 1000;
const H = Math.round(W / MAP_ASPECT);
const LNG_SCALE = Math.cos((((KOREA_BOUNDS.minLat + KOREA_BOUNDS.maxLat) / 2) * Math.PI) / 180);
const LAT_SPAN = KOREA_BOUNDS.maxLat - KOREA_BOUNDS.minLat;
const LNG_SPAN = (KOREA_BOUNDS.maxLng - KOREA_BOUNDS.minLng) * LNG_SCALE;

export function unproject(x: number, y: number): [number, number] {
  const lng = KOREA_BOUNDS.minLng + (x * LNG_SPAN) / (LNG_SCALE * W);
  const lat = KOREA_BOUNDS.maxLat - (y * LAT_SPAN) / H;
  return [lng, lat];
}

type Ring = [number, number][];

function pathToRings(d: string): Ring[] {
  const rings: Ring[] = [];
  let cur: Ring = [];
  for (const m of d.matchAll(/([MLZ])\s*([-\d.]+)?\s*([-\d.]+)?/g)) {
    if (m[1] === 'M') {
      if (cur.length > 2) rings.push(cur);
      cur = [unproject(Number(m[2]), Number(m[3]))];
    } else if (m[1] === 'L') {
      cur.push(unproject(Number(m[2]), Number(m[3])));
    } else if (m[1] === 'Z') {
      if (cur.length > 2) rings.push(cur);
      cur = [];
    }
  }
  if (cur.length > 2) rings.push(cur);
  // 닫힌 고리로
  return rings.map((r) => {
    const f = r[0]!;
    const l = r[r.length - 1]!;
    return f[0] === l[0] && f[1] === l[1] ? r : [...r, f];
  });
}

/** 교구마다 하나의 MultiPolygon. 구멍(안쪽 고리)은 만들지 않는다 — 판은 겉 윤곽만 쓴다 */
export function dioceseGeoJson() {
  return {
    type: 'FeatureCollection' as const,
    features: (
      shapes as unknown as Array<{ diocese: string; path: string; label: [number, number] }>
    ).map((s) => ({
      type: 'Feature' as const,
      properties: { diocese: s.diocese },
      geometry: {
        type: 'MultiPolygon' as const,
        coordinates: pathToRings(s.path).map((r) => [r]),
      },
    })),
  };
}

/** 한 교구의 경계 상자 [[서, 남], [동, 북]] — 교구를 눌렀을 때 그 교구로 지도를 확대하는 데 쓴다 */
export function dioceseBounds(name: string): [[number, number], [number, number]] | null {
  const f = dioceseGeoJson().features.find((x) => x.properties.diocese === name);
  if (!f) return null;
  let w = Infinity,
    so = Infinity,
    e = -Infinity,
    n = -Infinity;
  for (const poly of f.geometry.coordinates)
    for (const ring of poly)
      for (const [x, y] of ring) {
        w = Math.min(w, x);
        e = Math.max(e, x);
        so = Math.min(so, y);
        n = Math.max(n, y);
      }
  return Number.isFinite(w)
    ? [
        [w, so],
        [e, n],
      ]
    : null;
}

/** 교구 이름을 놓을 자리(경위도) */
export function dioceseLabelPoints(): Array<{ diocese: string; lngLat: [number, number] }> {
  return (shapes as unknown as Array<{ diocese: string; label: [number, number] }>).map((s) => ({
    diocese: s.diocese,
    lngLat: unproject(s.label[0], s.label[1]),
  }));
}
