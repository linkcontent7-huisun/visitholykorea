import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { paths } from '@/app/routes/paths';
import { useSettings } from '@/shared/i18n/use-settings';
import { MAP_ASPECT, jitterFor, projectToMap } from '@/features/map/lib/projection';
import { localizeRegionName } from '@/shared/i18n/domain-labels';
import shapes from '@/features/map/data/diocese-shapes.json';
import type { PilgrimageRoute } from '@/shared/types/domain';

/**
 * 전국 순례길 지도 — 순례길마다 십자가 마크 하나. 누르면 그 순례길 소개로 간다(사장님 2026-12-19).
 * 한국 윤곽과 교구 구획은 성지 지도(NationalMap)와 같은 그림을 쓴다.
 * 좌표(map_lat/map_lng)가 없는 순례길은 지도에 찍지 않고, 목록에서만 보인다.
 */
interface Shape {
  diocese: string;
  path: string;
  label: [number, number];
}
/** 좁은 교구의 글자를 이웃과 겹치지 않게 미는 값 */
const LABEL_OFFSET: Record<string, [number, number]> = { 서울: [30, -34], 인천: [-58, 22] };

const VIEW = { width: 1000, height: Math.round(1000 / MAP_ASPECT) };

interface RoutesMapProps {
  routes: PilgrimageRoute[];
  /** 넓은 화면: 지도 옆 목록과 짝 — 교구·마크를 누르면 이 값이 바뀐다. 없으면 마크가 곧바로 소개로 간다 */
  selectedDiocese?: string | null;
  onSelectDiocese?: (diocese: string | null) => void;
}

export function RoutesMap({ routes, selectedDiocese = null, onSelectDiocese }: RoutesMapProps) {
  const { language, t } = useSettings();
  const navigate = useNavigate();

  const markers = useMemo(() => {
    const out: Array<{ route: PilgrimageRoute; x: number; y: number }> = [];
    for (const route of routes) {
      const p = projectToMap(route.mapLat ?? null, route.mapLng ?? null, VIEW);
      if (!p) continue;
      // 같은 자리에 겹치는 길은 살짝 흩는다(같은 길은 항상 같은 값을 받는다)
      const j = jitterFor(route.id, 14);
      out.push({ route, x: p.x + j.x, y: p.y + j.y });
    }
    return out;
  }, [routes]);

  return (
    <svg
      viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
      className="h-auto w-full"
      role="group"
      aria-label={t('routesMapAria')}
    >
      {/* 세련된 한 톤 지도(2026-12-19 사장님): 바다는 옅은 청회색, 땅은 한 색, 경계는 얇은 흰 선.
          그림·구름·배 같은 장식은 뺐다. 성지찾기 지도의 DioceseLayer 는 건드리지 않는다. */}
      <rect width={VIEW.width} height={VIEW.height} rx={16} fill="#EEF2F6" />
      <g aria-hidden>
        {(shapes as Shape[]).map((sh) => {
          const on = selectedDiocese === sh.diocese;
          const dim = selectedDiocese && !on;
          return (
            <path
              key={sh.diocese}
              d={sh.path}
              fill={on ? '#C9D6EA' : '#DDE3EC'}
              fillOpacity={dim ? 0.55 : 1}
              stroke="#ffffff"
              strokeWidth={1.6}
              strokeLinejoin="round"
              className={
                onSelectDiocese ? 'cursor-pointer transition-colors hover:fill-[#CBD5E4]' : ''
              }
              onClick={onSelectDiocese ? () => onSelectDiocese(on ? null : sh.diocese) : undefined}
            />
          );
        })}
        {(shapes as Shape[]).map((sh) => (
          <text
            key={`${sh.diocese}-l`}
            x={sh.label[0] + (LABEL_OFFSET[sh.diocese]?.[0] ?? 0)}
            y={sh.label[1] + (LABEL_OFFSET[sh.diocese]?.[1] ?? 0)}
            textAnchor="middle"
            dominantBaseline="middle"
            fontSize={19}
            fontWeight={600}
            fill="#64748B"
            style={{ pointerEvents: 'none' }}
          >
            {localizeRegionName(sh.diocese, language)}
          </text>
        ))}
      </g>
      {markers.map(({ route, x, y }) => {
        const go = () =>
          onSelectDiocese
            ? onSelectDiocese(route.diocese ?? null)
            : navigate(paths.routeDetail(route.slug));
        return (
          <g
            key={route.id}
            role="link"
            tabIndex={0}
            aria-label={route.title}
            className="cursor-pointer outline-none"
            onClick={go}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                go();
              }
            }}
          >
            {/* 손가락으로 누르기 쉽게 보이지 않는 큰 원 */}
            <circle cx={x} cy={y} r={34} fill="transparent" />
            <circle
              cx={x}
              cy={y}
              r={19}
              className="fill-brand-blue stroke-white [stroke-width:3] drop-shadow-sm"
            />
            <path
              d={`M${x - 9} ${y - 2}H${x + 9}M${x} ${y - 11}V${y + 11}`}
              stroke="white"
              strokeWidth={4.5}
              strokeLinecap="round"
            />
          </g>
        );
      })}
    </svg>
  );
}
