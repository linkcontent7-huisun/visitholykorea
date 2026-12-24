import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { paths as appPaths } from '@/app/routes/paths';
import { useSettings } from '@/shared/i18n/use-settings';
import { MAP_ASPECT, jitterFor, projectToMap } from '@/features/map/lib/projection';
import { localizeRegionName } from '@/shared/i18n/domain-labels';
import shapes from '@/features/map/data/diocese-shapes.json';
import type { PilgrimageRoute } from '@/shared/types/domain';
import type { RoutePathPoint } from '../api/pilgrimage-routes.repository';
import { routeColor } from '../lib/route-colors';

/**
 * 전국 순례길 지도 — 컴퓨터·휴대폰이 같은 모양과 같은 동작(사장님 2026-12-19).
 * 처음에는 길마다 십자가 마크 하나. 지역(교구)을 누르면 그 지역으로 지도가 확대되고,
 * 그 지역 순례길이 색깔 선으로 나타나 출발 → 경유 → 도착이 한눈에 보인다.
 * 한국 윤곽과 교구 구획은 성지 지도(NationalMap)와 같은 그림을 쓴다.
 * 좌표가 없는 길은 선을 못 긋고 마크만 보인다.
 */
type Box = { x: number; y: number; w: number; h: number };
interface Shape {
  diocese: string;
  path: string;
  label: [number, number];
}
/** 좁은 교구의 글자를 이웃과 겹치지 않게 미는 값 */
const LABEL_OFFSET: Record<string, [number, number]> = { 서울: [30, -34], 인천: [-58, 22] };

/** 교구 그림의 네모 범위(그림 경로의 M·L 절대 좌표에서 읽는다) */
function shapeBox(d: string): Box {
  const n = d.match(/-?\d+(?:\.\d+)?/g)?.map(Number) ?? [];
  let x0 = Infinity,
    y0 = Infinity,
    x1 = -Infinity,
    y1 = -Infinity;
  for (let i = 0; i + 1 < n.length; i += 2) {
    x0 = Math.min(x0, n[i]!);
    x1 = Math.max(x1, n[i]!);
    y0 = Math.min(y0, n[i + 1]!);
    y1 = Math.max(y1, n[i + 1]!);
  }
  return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
}
const SHAPE_BOX = new Map((shapes as Shape[]).map((sh) => [sh.diocese, shapeBox(sh.path)]));

const VIEW = { width: 1000, height: Math.round(1000 / MAP_ASPECT) };
const FULL: Box = { x: 0, y: 0, w: VIEW.width, h: VIEW.height };

interface RoutesMapProps {
  routes: PilgrimageRoute[];
  paths: Record<string, RoutePathPoint[]>;
  selectedDiocese: string | null;
  onSelectDiocese: (diocese: string | null) => void;
}

export function RoutesMap({ routes, paths, selectedDiocese, onSelectDiocese }: RoutesMapProps) {
  const { language, t } = useSettings();
  const navigate = useNavigate();
  const [box, setBox] = useState<Box>(FULL);
  const boxRef = useRef(box);
  boxRef.current = box;

  const scale = box.w / VIEW.width; // 확대할수록 글자·점을 줄여 같은 크기로 보이게
  const px = (n: number) => n * scale;

  const markers = useMemo(() => {
    const out: Array<{ route: PilgrimageRoute; x: number; y: number }> = [];
    for (const route of routes) {
      const p = projectToMap(route.mapLat ?? null, route.mapLng ?? null, VIEW);
      if (!p) continue;
      const j = jitterFor(route.id, 14);
      out.push({ route, x: p.x + j.x, y: p.y + j.y });
    }
    return out;
  }, [routes]);

  const lines = useMemo(() => {
    const out: Array<{
      route: PilgrimageRoute;
      color: string;
      pts: Array<{ x: number; y: number; name: string }>;
    }> = [];
    routes.forEach((route, i) => {
      if (!selectedDiocese || route.diocese !== selectedDiocese) return;
      const pts: Array<{ x: number; y: number; name: string }> = [];
      for (const p of paths[route.id] ?? []) {
        const q = projectToMap(p.lat, p.lng, VIEW);
        if (q) pts.push({ x: q.x, y: q.y, name: p.name });
      }
      if (pts.length < 2) return;
      // 여러 지역에 걸친 길(예: 김대건 전국길)은 이 지역 지도에 그으면 전국으로 뻗어 지저분하다 — 그리지 않는다
      const own = SHAPE_BOX.get(selectedDiocese);
      const xs = pts.map((q) => q.x);
      const ys = pts.map((q) => q.y);
      const spanW = Math.max(...xs) - Math.min(...xs);
      const spanH = Math.max(...ys) - Math.min(...ys);
      if (own && (spanW > own.w * 1.0 || spanH > own.h * 1.0)) return;
      out.push({ route, color: routeColor(i), pts });
    });
    return out;
  }, [routes, paths, selectedDiocese]);
  const lined = new Set(lines.map((l) => l.route.id));

  // 보이는 영역: 선이 있으면 선 전체에, 없으면 그 교구 모양에 맞춘다(0.4초 부드럽게)
  const fitKey = `${selectedDiocese ?? ''}|${lines.map((l) => l.route.id).join(',')}`;
  useEffect(() => {
    let target = FULL;
    const own = selectedDiocese ? SHAPE_BOX.get(selectedDiocese) : undefined;
    if (selectedDiocese && own) {
      let b = own;
      if (lines.length > 0) {
        const xs = lines.flatMap((l) => l.pts.map((q) => q.x));
        const ys = lines.flatMap((l) => l.pts.map((q) => q.y));
        b = {
          x: Math.min(...xs),
          y: Math.min(...ys),
          w: Math.max(...xs) - Math.min(...xs),
          h: Math.max(...ys) - Math.min(...ys),
        };
      }
      let w = Math.max(b.w * 1.35, 110);
      let h = Math.max(b.h * 1.35, 110 / MAP_ASPECT);
      if (w / h > MAP_ASPECT) h = w / MAP_ASPECT;
      else w = h * MAP_ASPECT;
      target = { x: b.x + b.w / 2 - w / 2, y: b.y + b.h / 2 - h / 2, w, h };
    }
    const from = boxRef.current;
    const t0 = performance.now();
    let raf = 0;
    const step = (now: number) => {
      const k = Math.min(1, (now - t0) / 400);
      const e = 1 - Math.pow(1 - k, 3);
      setBox({
        x: from.x + (target.x - from.x) * e,
        y: from.y + (target.y - from.y) * e,
        w: from.w + (target.w - from.w) * e,
        h: from.h + (target.h - from.h) * e,
      });
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fitKey]);

  return (
    <svg
      viewBox={`${box.x} ${box.y} ${box.w} ${box.h}`}
      className="h-auto w-full rounded-2xl"
      style={{ aspectRatio: `${VIEW.width} / ${VIEW.height}` }}
      role="group"
      aria-label={t('routesMapAria')}
    >
      <rect x={-2000} y={-2000} width={5000} height={5000} fill="#EEF2F6" />
      <g>
        {(shapes as Shape[]).map((sh) => {
          const on = selectedDiocese === sh.diocese;
          const dim = selectedDiocese && !on;
          return (
            <path
              key={sh.diocese}
              d={sh.path}
              fill={on ? '#E4EBF5' : '#DDE3EC'}
              fillOpacity={dim ? 0.6 : 1}
              stroke="#ffffff"
              strokeWidth={px(1.6)}
              strokeLinejoin="round"
              className="cursor-pointer transition-colors hover:fill-[#CBD5E4]"
              onClick={() => onSelectDiocese(on ? null : sh.diocese)}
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
            fontSize={px(selectedDiocese === sh.diocese ? 22 : 19)}
            fontWeight={600}
            fill="#64748B"
            fillOpacity={selectedDiocese && selectedDiocese !== sh.diocese ? 0.5 : 1}
            style={{ pointerEvents: 'none' }}
          >
            {localizeRegionName(sh.diocese, language)}
          </text>
        ))}
      </g>

      {/* 선: 지역을 열었을 때만. 출발은 «출발», 마지막은 «도착», 가운데는 번호 */}
      {lines.map(({ route, color, pts }) => (
        <g key={`line-${route.id}`} aria-label={route.title}>
          <polyline
            points={pts.map((p) => `${p.x},${p.y}`).join(' ')}
            fill="none"
            stroke="#ffffff"
            strokeWidth={px(8)}
            strokeLinecap="round"
            strokeLinejoin="round"
            opacity={0.9}
          />
          <polyline
            points={pts.map((p) => `${p.x},${p.y}`).join(' ')}
            fill="none"
            stroke={color}
            strokeWidth={px(4.5)}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {pts.map((p, i) => {
            const first = i === 0;
            const last = i === pts.length - 1;
            return (
              <g key={i}>
                <circle
                  cx={p.x}
                  cy={p.y}
                  r={px(first || last ? 8.5 : 5.5)}
                  fill={first ? '#ffffff' : color}
                  stroke={color}
                  strokeWidth={px(first ? 4 : 2.5)}
                />
                {last && <circle cx={p.x} cy={p.y} r={px(3)} fill="#ffffff" />}
                {(first || last) && (
                  <text
                    x={p.x}
                    y={p.y - px(15)}
                    textAnchor="middle"
                    fontSize={px(15)}
                    fontWeight={800}
                    fill={color}
                    stroke="#ffffff"
                    strokeWidth={px(4)}
                    paintOrder="stroke"
                    style={{ pointerEvents: 'none' }}
                  >
                    {first ? t('routesMapStart') : t('routesMapEnd')}
                  </text>
                )}
              </g>
            );
          })}
        </g>
      ))}

      {/* 십자가 마크: 전체 보기에서는 모두, 지역을 열면 선이 없는 그 지역 길만 */}
      {markers.map(({ route, x, y }) => {
        if (selectedDiocese && (route.diocese !== selectedDiocese || lined.has(route.id)))
          return null;
        // 마커를 누르면 그 코스 상세로 바로 간다(사장님 2026-12-24). 교구 확대는 지도의 교구 면을 눌러서 한다.
        const go = () => navigate(appPaths.routeDetail(route.slug));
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
            <circle cx={x} cy={y} r={px(34)} fill="transparent" />
            <circle
              cx={x}
              cy={y}
              r={px(19)}
              className="fill-brand-blue stroke-white drop-shadow-sm"
              strokeWidth={px(3)}
            />
            <path
              d={`M${x - px(9)} ${y - px(2)}H${x + px(9)}M${x} ${y - px(11)}V${y + px(11)}`}
              stroke="white"
              strokeWidth={px(4.5)}
              strokeLinecap="round"
            />
          </g>
        );
      })}
    </svg>
  );
}
