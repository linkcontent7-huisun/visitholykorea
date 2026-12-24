import { useMemo } from 'react';
import { useSettings } from '@/shared/i18n/use-settings';
import { MAP_ASPECT, projectToMap } from '@/features/map/lib/projection';
import shapes from '@/features/map/data/diocese-shapes.json';

/**
 * 코스 상세의 지도 — 이 코스의 성지를 1, 2, 3… 순서대로 마커로 찍고 선으로 잇는다(사장님 2026-12-24).
 * 한국 윤곽은 전국 순례길 지도(RoutesMap)와 같은 그림을 쓴다. 선은 성지끼리 곧게 잇는 선이며
 * 실제 도로 경로가 아니다(도로 경로는 지도 업체의 길찾기 API 가 따로 필요).
 */
const VIEW = { width: 1000, height: Math.round(1000 / MAP_ASPECT) };

export interface StopPoint {
  id: string;
  name: string;
  lat: number | null;
  lng: number | null;
}

export function RouteStopsMap({
  stops,
  color = '#1C7ED6',
}: {
  stops: StopPoint[];
  color?: string;
}) {
  const { t } = useSettings();

  const pts = useMemo(() => {
    const out: Array<{ n: number; x: number; y: number; name: string }> = [];
    stops.forEach((s, i) => {
      const q = projectToMap(s.lat, s.lng, VIEW);
      if (q) out.push({ n: i + 1, x: q.x, y: q.y, name: s.name });
    });
    return out;
  }, [stops]);

  if (pts.length === 0) return null;

  // 보이는 영역: 찍힌 성지 전체 + 여백. 너무 좁으면(한 곳·가까운 곳) 최소 크기를 둔다
  const xs = pts.map((p) => p.x);
  const ys = pts.map((p) => p.y);
  const bx = Math.min(...xs);
  const by = Math.min(...ys);
  const bw = Math.max(...xs) - bx;
  const bh = Math.max(...ys) - by;
  let w = Math.max(bw * 1.5, 60);
  let h = Math.max(bh * 1.5, 60 / MAP_ASPECT);
  if (w / h > MAP_ASPECT) h = w / MAP_ASPECT;
  else w = h * MAP_ASPECT;
  const box = { x: bx + bw / 2 - w / 2, y: by + bh / 2 - h / 2, w, h };
  // 마커·선 굵기는 «지도 너비의 몇 %» 로 정한다 — 가까운 성지끼리 확대해도 폰에서 같은 크기로 보이게
  const px = (n: number) => (n * box.w) / 380;
  const line = pts.map((p) => `${p.x},${p.y}`).join(' ');

  return (
    <svg
      viewBox={`${box.x} ${box.y} ${box.w} ${box.h}`}
      className="h-auto w-full rounded-2xl"
      style={{ aspectRatio: `${VIEW.width} / ${VIEW.height}` }}
      role="img"
      aria-label={t('routeStopsMapAria')}
      data-testid="route-stops-map"
    >
      <rect x={-2000} y={-2000} width={5000} height={5000} fill="#EEF2F6" />
      {(shapes as Array<{ diocese: string; path: string }>).map((sh) => (
        <path
          key={sh.diocese}
          d={sh.path}
          fill="#DDE3EC"
          stroke="#ffffff"
          strokeWidth={px(1.6)}
          strokeLinejoin="round"
        />
      ))}
      {pts.length > 1 && (
        <>
          <polyline
            points={line}
            fill="none"
            stroke="#ffffff"
            strokeWidth={px(9)}
            strokeLinecap="round"
            strokeLinejoin="round"
            opacity={0.9}
          />
          <polyline
            points={line}
            fill="none"
            stroke={color}
            strokeWidth={px(5)}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </>
      )}
      {pts.map((p) => (
        <g key={p.n} data-stop={p.n}>
          <circle cx={p.x} cy={p.y} r={px(12)} fill={color} stroke="#ffffff" strokeWidth={px(3)} />
          <text
            x={p.x}
            y={p.y}
            textAnchor="middle"
            dominantBaseline="central"
            fontSize={px(p.n >= 10 ? 12 : 14)}
            fontWeight={800}
            fill="#ffffff"
            style={{ pointerEvents: 'none' }}
          >
            {p.n}
          </text>
        </g>
      ))}
    </svg>
  );
}
