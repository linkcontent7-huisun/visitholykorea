import { useCallback, useEffect, useRef, useState } from 'react';
import { Sheep } from './Sheep';

/**
 * 새해 카드 무대 (2026-12-27) — 성탄 카드처럼 SVG 한 장을 시간표로 움직인다(3D·WebGL 없음).
 * 가운데 아기 양(2027 정미년 양띠, 성탄 카드의 트리 자리)이나 해를 누르면 ① 해가 언덕 위로 떠오르며
 * 하늘이 밤에서 새벽빛으로(양이 해를 올려다본다) ② 줄에 달린 초롱이 왼쪽부터 켜지고 언덕 위 작은 성당 창에
 * 불이 들어온다 ③ (받은 카드) 양 옆 복주머니 끈이 풀리며 기도 쪽지가 나와 펼쳐진다.
 * 그림은 전부 직접 그렸다(특정 성당·작품을 본뜨지 않은 일반적인 작은 성당). 시간(ms)은 «해를 누른 때»부터.
 */
export const NY_RISE = 2400;
export const NY_LIGHT = 4600;
const NY_OPEN = NY_LIGHT + 500;
const NY_NOTE = NY_OPEN + 900;
export const NY_END = NY_NOTE + 2600;

const LANTERNS: [number, number][] = [
  [52, 214],
  [104, 226],
  [156, 233],
  [244, 233],
  [296, 226],
  [348, 214],
];

const ease = (x: number) => {
  const c = Math.min(1, Math.max(0, x));
  return c * c * (3 - 2 * c);
};

/** 시간표. 안 눌렀으면 -1. full 이 false(쓰는 사람 화면)면 불이 켜지는 데서 멈춘다. `?showt=` 로 장면 고정(점검용). */
export function useNewYearShow(full: boolean) {
  const [t, setT] = useState(() => {
    const v = Number(new URLSearchParams(window.location.search).get('showt'));
    return Number.isFinite(v) && v > 0 ? v : -1;
  });
  const raf = useRef(0);
  const t0 = useRef(0);
  const end = full ? NY_END : NY_LIGHT;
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
    t0.current = performance.now();
    raf.current = requestAnimationFrame(tick);
  }, [t, tick]);
  const skip = useCallback(() => {
    cancelAnimationFrame(raf.current);
    setT(end);
  }, [end]);
  useEffect(() => () => cancelAnimationFrame(raf.current), []);
  return { t, start, skip, end };
}

interface Props {
  t: number;
  full: boolean;
  onSun: () => void;
  /** 받은 카드: 쪽지에 쓰일 기도 */
  prayer?: string;
  label: string;
  /** 해를 누르라는 말(누르는 단추의 이름) */
  tapLabel: string;
}

export default function NewYearStage({ t, full, onSun, prayer = '', label, tapLabel }: Props) {
  const started = t >= 0;
  const rise = started ? ease(t / NY_RISE) : 0;
  const sunY = 318 - 150 * rise;
  const dawn = started ? ease(t / (NY_RISE + 600)) : 0;
  const lit = (i: number) => (started ? ease((t - NY_RISE - i * 280) / 400) : 0);
  const chapel = started ? ease((t - NY_RISE - 1500) / 600) : 0;
  const open = full ? ease((t - NY_OPEN) / 700) : 0;
  const note = full ? ease((t - NY_NOTE) / 900) : 0;
  const sparkle = full ? Math.max(0, (t - NY_OPEN) / 2600) : 0;
  // 기도 쪽지 크기 — 새해 인사카드는 150자까지라(사장님 12-27) 글이 길면 쪽지를 키우고 글자를 줄인다
  const len = prayer.length;
  const H = len <= 60 ? 156 : len <= 100 ? 190 : 240;
  // 한글은 글자 폭이 넓어 같은 글자 수라도 더 작게, 라틴 문자는 2px 크게
  const fs = (len <= 40 ? 20 : len <= 80 ? 17 : 14.5) + (/[\uac00-\ud7a3]/.test(prayer) ? 0 : 2);

  return (
    <svg viewBox="0 0 400 470" role="group" aria-label={label} className="scene">
      <defs>
        <linearGradient id="nynight" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#0a1430" />
          <stop offset="1" stopColor="#22305e" />
        </linearGradient>
        <linearGradient id="nydawn" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#3a5a9a" />
          <stop offset=".55" stopColor="#e9a46a" />
          <stop offset="1" stopColor="#ffd9a0" />
        </linearGradient>
        <radialGradient id="nysun">
          <stop offset="0" stopColor="#fff6cf" />
          <stop offset=".6" stopColor="#ffcf5e" />
          <stop offset="1" stopColor="#ff9a3c" />
        </radialGradient>
        <linearGradient id="nypaper" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fbf1d6" />
          <stop offset="1" stopColor="#efdcae" />
        </linearGradient>
      </defs>

      <rect x="0" y="0" width="400" height="470" fill="url(#nynight)" />
      <rect x="0" y="0" width="400" height="470" fill="url(#nydawn)" opacity={dawn * 0.9} />
      {/* 밤하늘 별 — 새벽이 오면 흐려진다 */}
      <g fill="#fff" opacity={0.8 * (1 - dawn)}>
        {[
          [40, 50],
          [120, 30],
          [210, 70],
          [300, 40],
          [360, 90],
          [80, 120],
          [260, 130],
        ].map(([x, y]) => (
          <circle key={`${x}-${y}`} cx={x} cy={y} r="1.6" />
        ))}
      </g>

      {/* 해(그림). 누르는 곳은 맨 위에 따로 둔다 — 언덕이 해 아래쪽을 덮어 그 자리를 누르면 안 눌리던 문제(2026-12-27 캡처) */}
      <circle
        cx="200"
        cy={sunY}
        r={64 + 20 * rise}
        fill="#ffd66b"
        opacity={0.18 + 0.12 * rise}
        className={started ? '' : 'halo'}
      />
      <circle cx="200" cy={sunY} r="40" fill="url(#nysun)" />

      {/* 먼 언덕과 가까운 언덕 */}
      <path d="M0 330 Q80 280 160 318 T320 300 T400 316 V470 H0z" fill="#2b3f6b" />
      <path
        d="M0 360 Q100 318 200 340 T400 352 V470 H0z"
        fill="#1b2a4c"
        opacity={1 - dawn * 0.25}
      />

      {/* 언덕 위 작은 성당(일반적인 모양) */}
      <g transform="translate(62 324) scale(.85)">
        <rect x="-26" y="-4" width="52" height="40" fill="#f2ead8" />
        <path d="M-32 -2 L0 -28 L32 -2z" fill="#8a3b2e" />
        <rect x="-5" y="-60" width="10" height="34" fill="#f2ead8" />
        <path d="M-9 -60 L0 -70 L9 -60z" fill="#8a3b2e" />
        <rect x="-1.2" y="-86" width="2.4" height="16" fill="#e8c86a" />
        <rect x="-6" y="-81" width="12" height="2.4" fill="#e8c86a" />
        <rect
          x="-7"
          y="12"
          width="14"
          height="24"
          rx="7"
          fill={chapel > 0 ? '#ffcf6b' : '#4a5470'}
          opacity={0.5 + 0.5 * chapel}
        />
        <rect x="-20" y="6" width="8" height="12" rx="4" fill="#ffcf6b" opacity={chapel} />
        <rect x="12" y="6" width="8" height="12" rx="4" fill="#ffcf6b" opacity={chapel} />
      </g>

      {/* 초롱 줄 */}
      <path d="M20 200 Q110 246 200 236 T380 200" fill="none" stroke="#5d4a36" strokeWidth="1.6" />
      {LANTERNS.map(([x, y], i) => {
        const on = lit(i);
        return (
          <g key={x} transform={`translate(${x} ${y})`}>
            <line x1="0" y1="-8" x2="0" y2="0" stroke="#5d4a36" strokeWidth="1.4" />
            <circle r={16} fill="#ffcf6b" opacity={on * 0.35} />
            <rect x="-9" y="0" width="18" height="22" rx="7" fill={i % 2 ? '#c4323f' : '#2e5fa8'} />
            <rect x="-9" y="6" width="18" height="10" fill="#ffd98a" opacity={0.25 + 0.75 * on} />
            <rect x="-6" y="-2" width="12" height="3" fill="#e8c86a" />
            <rect x="-6" y="21" width="12" height="3" fill="#e8c86a" />
          </g>
        );
      })}

      {/* 아기 양 — 성탄 카드의 트리 자리(가운데). 불이 켜지면 살짝 들썩이고, 가끔 눈을 깜빡인다 */}
      <g
        transform={`translate(200 ${(366 - (lit(5) > 0 ? Math.abs(Math.sin(t / 420)) * 4 : 0)).toFixed(1)}) scale(1.18)`}
      >
        <Sheep look={rise} blink={started && t % 3200 < 160} />
      </g>

      {/* 복주머니 */}
      <g transform="translate(318 426) scale(.72)">
        <ellipse cx="0" cy="34" rx="58" ry="8" fill="#000" opacity=".25" />
        <path
          d="M-46 4 C-60 30 -40 40 0 40 C40 40 60 30 46 4 C40 -6 24 -10 0 -10 C-24 -10 -40 -6 -46 4z"
          fill="#c4323f"
        />
        <path d="M-40 14 C-20 22 20 22 40 14" fill="none" stroke="#e8c86a" strokeWidth="2.4" />
        <g
          style={{
            transform: `translateY(${(-14 * open).toFixed(1)}px)`,
            transformOrigin: '0 -12px',
          }}
        >
          <path
            d={`M-22 -10 C-26 ${-26 - 6 * open} -8 -28 0 -18 C8 -28 26 ${-26 - 6 * open} 22 -10z`}
            fill="#d84452"
          />
          <rect x="-24" y="-14" width="48" height="5" rx="2.5" fill="#2e5fa8" />
          <circle cx="0" cy="-12" r="4" fill="#e8c86a" />
        </g>
        <text x="0" y="30" textAnchor="middle" fontSize="15" fontWeight="800" fill="#ffe6a6">
          福
        </text>
      </g>

      {/* 반짝임 */}
      {sparkle > 0 && sparkle < 1 && (
        <g fill="#fff3b0">
          {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
            const a = (i / 8) * Math.PI * 2;
            const r = 30 + 120 * sparkle;
            return (
              <circle
                key={i}
                cx={318 + Math.cos(a) * r * 0.7}
                cy={410 + Math.sin(a) * r * 0.5 - 60 * sparkle}
                r={2.2 * (1 - sparkle) + 0.6}
                opacity={1 - sparkle}
              />
            );
          })}
        </g>
      )}

      {/* 기도 쪽지 */}
      {note > 0 && prayer && (
        <g
          transform={`translate(${(318 - 118 * note).toFixed(1)} ${(410 - 180 * note).toFixed(1)}) scale(${(0.3 + 0.7 * note).toFixed(3)})`}
        >
          <circle r={H / 2 + 50} fill="#ffe9a8" opacity={0.12} />
          <rect
            x="-150"
            y={-H / 2}
            width="300"
            height={H}
            rx="10"
            fill="url(#nypaper)"
            stroke="#c9a566"
            strokeWidth="1.5"
          />
          <rect x="-150" y={-H / 2} width="300" height="10" rx="5" fill="#c4323f" />
          <foreignObject x="-136" y={-H / 2 + 16} width="272" height={H - 28}>
            <div
              style={{
                height: H - 28,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                textAlign: 'center',
                opacity: ease((note - 0.4) / 0.6),
                color: '#3b2410',
                fontFamily: "'Gowun Batang','Nanum Myeongjo',serif",
                fontWeight: 700,
                fontSize: fs,
                lineHeight: len > 100 ? 1.5 : 1.6,
                wordBreak: 'keep-all',
                overflowWrap: 'anywhere',
              }}
            >
              {prayer}
            </div>
          </foreignObject>
        </g>
      )}
      {/* 누르는 곳 — 양과 해 둘레를 넉넉히(손가락), 언덕·초롱보다 위에 */}
      {!started && (
        <g
          className="sun"
          role="button"
          tabIndex={0}
          aria-label={tapLabel}
          onClick={onSun}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onSun();
            }
          }}
          style={{ cursor: 'pointer' }}
        >
          <circle cx="200" cy={sunY} r="64" fill="transparent" />
          <circle cx="200" cy="372" r="80" fill="transparent" />
        </g>
      )}
    </svg>
  );
}
