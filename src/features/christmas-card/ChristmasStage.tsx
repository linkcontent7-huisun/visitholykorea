import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * 성탄 카드 무대 (2026-12-22) — 3D 라이브러리 없이 SVG 한 장을 시간표로 움직인다.
 * 별을 누르면 ① 별이 트리를 나선으로 돌아 오르고 ② 전구가 아래부터 켜지며 화면이 천천히 다가오고
 * ③ (받은 카드) 선물상자 뚜껑이 열려 빛기둥이 솟고 ④ 화면이 물러나며 명동대성당 전경과 반짝이 ⑤ 마지막 화면.
 * WebGL 이 필요 없어 오래된 폰에서도 같은 모양으로 열린다. 그림은 전부 직접 그렸다.
 * 시간(ms)은 «별을 누른 때» 부터 센다.
 */
export const T_CLIMB = 2400;
export const T_LIGHT = 5600;
export const T_GIFT = 8000;
export const T_END = 11500;

const BULBS: [number, number, string][] = [
  [200, 150, '#ff6b5e'],
  [168, 190, '#ffd35e'],
  [232, 196, '#7bd6ff'],
  [140, 236, '#ffd35e'],
  [200, 240, '#ff6b5e'],
  [262, 238, '#7bd6ff'],
  [112, 292, '#7bd6ff'],
  [168, 296, '#ff6b5e'],
  [232, 292, '#ffd35e'],
  [288, 296, '#ff6b5e'],
  [92, 348, '#ffd35e'],
  [150, 352, '#7bd6ff'],
  [210, 350, '#ffd35e'],
  [268, 350, '#7bd6ff'],
  [316, 346, '#ff6b5e'],
];
// 아래에 있는 전구부터 켠다
const ORDER = BULBS.map((_, i) => i).sort((a, b) => (BULBS[b]?.[1] ?? 0) - (BULBS[a]?.[1] ?? 0));

const ease = (x: number) => {
  const c = Math.min(1, Math.max(0, x));
  return c * c * (3 - 2 * c);
};

/** 시간표. started 가 false 면 t 는 -1(아직 안 누름). full 이 false 면(쓰는 사람 화면) 전구까지만 하고 멈춘다. */
export function useShow(full: boolean) {
  // 점검용: `?showt=4500` 이면 그 시각(ms)의 장면에 멈춰 보여 준다
  const [t, setT] = useState(() => {
    const v = Number(new URLSearchParams(window.location.search).get('showt'));
    return Number.isFinite(v) && v > 0 ? v : -1;
  });
  const raf = useRef(0);
  const t0 = useRef(0);
  const end = full ? T_END : T_LIGHT;

  const tick = useCallback(
    (now: number) => {
      const e = now - t0.current;
      if (e >= end) {
        setT(end);
        return;
      }
      setT(e);
      raf.current = requestAnimationFrame(tick);
    },
    [end],
  );
  const start = useCallback(() => {
    if (t >= 0) return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      setT(end);
      return;
    }
    t0.current = performance.now();
    raf.current = requestAnimationFrame(tick);
  }, [t, end, tick]);
  const skip = useCallback(() => {
    cancelAnimationFrame(raf.current);
    setT(end);
  }, [end]);
  useEffect(() => () => cancelAnimationFrame(raf.current), []);
  return { t, start, skip, end };
}

interface StageProps {
  t: number;
  full: boolean;
  name: string;
  hasGift: boolean;
  onStar: () => void;
}

/** 별이 트리를 돌아 오르는 길 (u: 0~1) */
function starAt(u: number): [number, number] {
  const k = ease(u);
  const r = 70 * (1 - k) * Math.min(1, k * 6 + 0.15);
  const a = k * Math.PI * 4.4;
  return [200 + r * Math.sin(a), 418 - 318 * k];
}

export default function ChristmasStage({ t, full, name, hasGift, onStar }: StageProps) {
  const started = t >= 0;
  const climbU = started ? Math.min(1, t / T_CLIMB) : 0;
  const [sx, sy] = started ? starAt(climbU) : [200, 418];
  const lightT = t - T_CLIMB;
  const done = t >= T_LIGHT;

  // 카메라: 켜지는 동안 천천히 다가오며 살짝 돌고, 선물 뒤에는 물러난다
  const zoomIn = started ? ease(t / T_LIGHT) * 0.12 : 0;
  const pull = full ? ease((t - T_GIFT) / (T_END - T_GIFT)) : 0;
  const scale = 1 + zoomIn - pull * 0.4;
  const sway = started ? Math.sin(Math.min(t, T_GIFT) / 1500) * 1.6 * (1 - pull) : 0;
  const camY = 235 - pull * -30;
  const cam = `translate(200 ${camY}) rotate(${sway.toFixed(2)}) scale(${scale.toFixed(3)}) translate(-200 -235)`;

  const trail: [number, number][] = [];
  if (started && climbU < 1) {
    for (let k = 1; k <= 22; k += 1) trail.push(starAt(Math.max(0, climbU - k * 0.014)));
  }

  const giftOpen = full && hasGift && t >= T_LIGHT + 300;
  const pillar =
    full && hasGift ? ease((t - T_LIGHT - 300) / 900) * (1 - ease((t - T_GIFT - 600) / 1200)) : 0;
  const burst = full ? Math.max(0, (t - (T_GIFT + 200)) / 2400) : 0;
  const starY = done ? 100 : sy;
  const starX = done ? 200 : sx;

  return (
    <svg viewBox="0 0 400 470" role="img" aria-label="명동대성당 앞 성탄 트리" className="scene">
      <defs>
        <linearGradient id="xpillar" x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor="#fff3b0" stopOpacity=".95" />
          <stop offset="1" stopColor="#fff3b0" stopOpacity="0" />
        </linearGradient>
      </defs>
      <g transform={cam}>
        <rect x="-300" y="-300" width="1000" height="740" fill="#0d1a3c" />
        {/* 멀리 있는 숲 */}
        <g fill="#0f2147">
          <path d="M-300 440V372l30-40 30 40 28-52 28 52 32-44 32 44 30-56 30 56 34-46 34 46 30-50 30 50 36-40 36 40 30-56 30 56 34-42 34 42 30-50 30 50 36-44 36 44 40-48 40 48V440z" />
        </g>
        <g fill="#16264f" opacity=".95">
          <path d="M0 440V300h34l16-70 16 70h30V250l26-80 26 80v50h24V190l12-90 12 90v110h22l14-50 14 50h40v140z" />
          <rect x="262" y="130" width="14" height="170" />
          <path d="M255 130l14-46 14 46z" />
          <rect x="236" y="190" width="10" height="110" />
          <path d="M231 190l10-34 10 34z" />
        </g>
        <path d="M-300 440h1000v200H-300z" fill="#cfdbf0" />
        <rect x="190" y="396" width="20" height="44" fill="#6b4a2e" />
        <path fill="#14532d" d="M200 112l62 118h-34l76 100h-52l66 80H82l66-80H96l76-100h-34z" />
        <path fill="#1d7a43" opacity=".55" d="M200 132l46 92h-26l62 84H118l62-84h-26z" />
        {BULBS.map(([x, y, c], i) => {
          const at = ORDER.indexOf(i) * 190;
          const on = started && lightT > at;
          const glow = on ? Math.min(1, (lightT - at) / 260) : 0;
          return (
            <g key={i}>
              {on && <circle cx={x} cy={y} r={6 + 8 * glow} fill={c} opacity={0.22 * glow} />}
              <circle
                cx={x}
                cy={y}
                r="6"
                fill={on ? c : '#37503f'}
                className={done ? 'bulb on' : 'bulb'}
              />
            </g>
          );
        })}

        {/* 선물상자: 이름표가 붙어 있다 */}
        {full && hasGift && (
          <g transform="translate(222 396)">
            {pillar > 0 && (
              <rect x="6" y="-380" width="30" height="400" fill="url(#xpillar)" opacity={pillar} />
            )}
            <rect x="0" y="12" width="42" height="32" rx="3" fill="#b3202f" />
            <rect x="18" y="12" width="6" height="32" fill="#ffd35e" />
            <g
              transform={giftOpen ? 'translate(2 -12) rotate(-14 21 8)' : undefined}
              style={{ transition: 'transform .7s' }}
            >
              <rect x="-3" y="2" width="48" height="11" rx="3" fill="#cf2a3b" />
              <rect x="18" y="2" width="6" height="11" fill="#ffd35e" />
            </g>
            <text x="21" y="64" textAnchor="middle" fontSize="11" fill="#ffe9a8">
              보낸 사람 {name}
            </text>
          </g>
        )}

        {/* 별 따라오는 금빛 꼬리 */}
        {trail.map(([x, y], i) => (
          <circle
            key={i}
            cx={x}
            cy={y}
            r={Math.max(1, 6 - i * 0.25)}
            fill="#ffe27a"
            opacity={0.7 - i * 0.03}
          />
        ))}

        {/* 별 */}
        <g
          onClick={started ? undefined : onStar}
          role={started ? undefined : 'button'}
          aria-label={started ? undefined : '별 누르기'}
          tabIndex={started ? undefined : 0}
          onKeyDown={(e) => {
            if (!started && (e.key === 'Enter' || e.key === ' ')) onStar();
          }}
          style={{ cursor: started ? 'default' : 'pointer' }}
        >
          <circle
            cx={starX}
            cy={starY}
            r={started ? 34 : 40}
            fill="#ffd35e"
            opacity={started ? 0.3 : 0.2}
            className={started ? undefined : 'halo'}
          />
          <path
            transform={`translate(${starX.toFixed(1)} ${starY.toFixed(1)}) rotate(${(climbU * 360).toFixed(0)})`}
            d="M0-22l6.6 14.4 15.6 1.8-11.6 10.6 3.2 15.6L0 12 -13.8 20.4l3.2-15.6L-22-7.8l15.6-1.8z"
            fill="#ffe27a"
            stroke="#fff3b0"
            strokeWidth="2"
            className="starpath"
          />
        </g>

        {/* 별이 자리에 앉을 때·물러날 때 터지는 반짝이 */}
        {burst > 0 &&
          burst < 1 &&
          Array.from({ length: 26 }, (_, i) => {
            const a = (i / 26) * Math.PI * 2;
            const d = 20 + (60 + (i % 5) * 18) * burst;
            return (
              <circle
                key={i}
                cx={200 + Math.cos(a) * d}
                cy={96 + Math.sin(a) * d * 0.9 - 40 * burst}
                r={3 - burst * 2}
                fill={i % 3 === 0 ? '#fff3b0' : '#ffd35e'}
                opacity={1 - burst}
              />
            );
          })}
      </g>
    </svg>
  );
}
