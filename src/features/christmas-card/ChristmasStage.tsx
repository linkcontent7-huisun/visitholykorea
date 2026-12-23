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
export const T_END = 12600;
// 선물상자에서 두루마리가 나와(SC0) 앞으로 다가오고(SC1) 펼쳐진다(SC2). 글은 펼쳐지는 동안 떠오른다.
const SC0 = T_LIGHT + 700;
const SC1 = SC0 + 1500;
const SC2 = SC1 + 2000;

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
    // «움직임 줄이기»(절전·애니메이션 끔) 폰도 연출을 보여 준다 — 눌러야 시작하고 건너뛰기가 있다. (2026-12-23 폰에서 바로 끝 화면으로 건너뛰던 문제)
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
  /** 받는 카드: 두루마리에 쓰일 기도 */
  prayer?: string;
}

/** 별이 트리를 돌아 오르는 길 (u: 0~1) */
function starAt(u: number): [number, number] {
  const k = ease(u);
  const r = 70 * (1 - k) * Math.min(1, k * 6 + 0.15);
  const a = k * Math.PI * 4.4;
  return [200 + r * Math.sin(a), 418 - 318 * k];
}

export default function ChristmasStage({
  t,
  full,
  name,
  hasGift,
  onStar,
  prayer = '',
}: StageProps) {
  const started = t >= 0;
  const climbU = started ? Math.min(1, t / T_CLIMB) : 0;
  const [sx, sy] = started ? starAt(climbU) : [200, 418];
  const lightT = t - T_CLIMB;
  const done = t >= T_LIGHT;

  // 카메라: 켜지는 동안 천천히 다가오며 살짝 돌고, 선물 뒤에는 물러난다
  const zoomIn = started ? ease(t / T_LIGHT) * 0.12 : 0;
  const pull = 0; // 두루마리 글이 잘 읽히도록 카메라는 물러나지 않는다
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
          <g transform="translate(268 396)">
            {pillar > 0 && (
              <rect
                x="6"
                y="-300"
                width="30"
                height="320"
                fill="url(#xpillar)"
                opacity={pillar * 0.8}
              />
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
          </g>
        )}

        {/* 보낸 사람 이름표: 어두운 바탕에 큰 흰 글씨 */}
        {full && hasGift && t < SC0 && (
          <g transform="translate(200 34)">
            <rect
              x="-112"
              y="-17"
              width="224"
              height="34"
              rx="17"
              fill="#0d1836"
              stroke="#e8c86a"
              strokeWidth="1.5"
            />
            <text x="0" y="6" textAnchor="middle" fontSize="18" fontWeight="700" fill="#fff">
              <tspan fill="#ffd35e">보낸 사람 </tspan>
              {name}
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

        {/* 눌러 보세요 안내: 별 바로 위에서 위아래로 움직이는 금빛 말풍선 */}
        {!started && (
          <g
            className="tapcue"
            transform="translate(200 330)"
            onClick={onStar}
            style={{ cursor: 'pointer' }}
          >
            <rect
              x="-150"
              y="-34"
              width="300"
              height="64"
              rx="32"
              fill="#ffd35e"
              stroke="#fff3b0"
              strokeWidth="3"
            />
            <path d="M-12 30h24l-12 16z" fill="#ffd35e" />
            <text x="0" y="-5" textAnchor="middle" fontSize="23" fontWeight="800" fill="#1a1a2e">
              👆 별을 눌러 보세요
            </text>
            <text x="0" y="19" textAnchor="middle" fontSize="16" fontWeight="700" fill="#4a2c0a">
              기도 선물이 열려요
            </text>
          </g>
        )}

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
            r={started ? 34 : 58}
            fill="#ffd35e"
            opacity={started ? 0.3 : 0.5}
            className={started ? undefined : 'halo'}
          />
          <path
            transform={`translate(${starX.toFixed(1)} ${starY.toFixed(1)}) rotate(${(climbU * 360).toFixed(0)}) scale(${started ? 1 : 1.7})`}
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
      {full && hasGift && prayer && t >= SC0 && <Scroll t={t} prayer={prayer} />}
    </svg>
  );
}

const lerp = (a: number, b: number, k: number) => a + (b - a) * k;

/** 선물상자에서 나온 파피루스 두루마리 — 앞으로 다가오며 펼쳐지고 기도 글이 나온다 */
function Scroll({ t, prayer }: { t: number; prayer: string }) {
  const travel = ease((t - SC0) / (SC1 - SC0));
  const un = ease((t - SC1) / (SC2 - SC1));
  const PH = 280;
  const H = lerp(0, PH, un);
  const W = lerp(150, 300, un);
  const cx = lerp(293, 200, travel);
  const cy = lerp(435, 235, travel) - Math.sin(Math.PI * travel) * 46;
  const sc = lerp(0.3, 1, travel);
  const rot = lerp(-28, 0, travel);
  const text = ease((t - SC1 - 500) / 1100);
  const size = prayer.length > 50 ? 17 : prayer.length > 28 ? 19 : 22;
  const roll = (y: number, key: string) => (
    <g key={key} transform={`translate(0 ${y})`}>
      <rect
        x={-W / 2}
        y="-13"
        width={W}
        height="26"
        rx="13"
        fill="url(#xpap)"
        stroke="#9a7440"
        strokeWidth="1.5"
      />
      <ellipse
        cx={-W / 2 + 3}
        cy="0"
        rx="6"
        ry="13"
        fill="#d9b878"
        stroke="#9a7440"
        strokeWidth="1.5"
      />
      <ellipse cx={-W / 2 + 3} cy="0" rx="2" ry="6" fill="none" stroke="#9a7440" strokeWidth="1" />
      <ellipse
        cx={W / 2 - 3}
        cy="0"
        rx="6"
        ry="13"
        fill="#d9b878"
        stroke="#9a7440"
        strokeWidth="1.5"
      />
    </g>
  );
  return (
    <g>
      <rect x="0" y="0" width="400" height="470" fill="#08122b" opacity={un * 0.5} />
      <g
        transform={`translate(${cx.toFixed(1)} ${cy.toFixed(1)}) rotate(${rot.toFixed(1)}) scale(${sc.toFixed(3)})`}
      >
        <defs>
          <linearGradient id="xpap" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#f6e6b8" />
            <stop offset=".5" stopColor="#e9d193" />
            <stop offset="1" stopColor="#c9a566" />
          </linearGradient>
        </defs>
        <circle r={110 * un + 30} fill="#ffe9a8" opacity={0.1 + 0.05 * un} />
        {H > 2 && (
          <rect
            x={-W / 2 + 10}
            y={-H / 2}
            width={W - 20}
            height={H}
            fill="#f3e2b0"
            stroke="#c9a566"
            strokeWidth="1"
          />
        )}
        {roll(-H / 2, 'top')}
        {H > 2 && roll(H / 2, 'bottom')}
        {H > 60 && (
          <foreignObject x={-W / 2 + 26} y={-H / 2 + 16} width={W - 52} height={H - 32}>
            <div
              style={{
                height: PH - 32,
                marginTop: -(PH - H) / 2,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                textAlign: 'center',
                opacity: text,
                color: '#3b2410',
                fontFamily: "'Gowun Batang','Nanum Myeongjo',serif",
                fontWeight: 700,
                fontSize: size,
                lineHeight: 1.7,
                wordBreak: 'keep-all',
                overflowWrap: 'anywhere',
              }}
            >
              {prayer}
            </div>
          </foreignObject>
        )}
      </g>
    </g>
  );
}
