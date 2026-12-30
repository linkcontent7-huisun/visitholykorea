import { useCallback, useEffect, useRef, useState } from 'react';
import { StandingSheep, SHOULDER, WoolArm } from './StandingSheep';

/**
 * 새해 카드 무대 (2026-12-27) — 성탄 카드처럼 SVG 한 장을 시간표로 움직인다(3D·WebGL 없음).
 * 12-27 저녁 사장님: «남색 배경 그대로인데 바꾸고 싶어» → 크림·연분홍 바탕, 붉은 2027, 초록 언덕·소나무로 다시 그렸다.
 * 가운데 아기 양(2027 정미년 양띠, 성탄 카드의 트리 자리)이나 해를 누르면 ① 해가 양 뒤로 떠오르고(양이 해를
 * 올려다본다) 2027 이 한 번 튄다 ② 색동 깃발이 왼쪽부터 하나씩 펴지고 언덕 위 작은 성당 창에 불이 들어온다
 * ③ (받은 카드) 복주머니 끈이 풀리며 기도 쪽지가 나와 펼쳐진다.
 * 그림은 전부 직접 그렸다(사장님이 보낸 블로그 카드 그림은 분위기 참고만, 모양·문구·캐릭터는 베끼지 않음.
 * 성당도 특정 성당을 본뜨지 않은 일반적인 모양). 시간(ms)은 «해를 누른 때»부터.
 */
export const NY_RISE = 2400;
export const NY_LIGHT = 4600;
const NY_OPEN = NY_LIGHT + 500;
const NY_NOTE = NY_OPEN + 900;
export const NY_END = NY_NOTE + 2600;

// 색동 깃발 자리(줄 위) — 9개
const FLAGS: [number, number][] = [44, 82, 120, 160, 200, 240, 280, 318, 356].map((x) => {
  const u = (x - 14) / 372;
  return [x, 158 + 48 * u * (1 - u) * 2 - 0.5];
});
const FLAG_COLORS = ['#e9503d', '#f2b33d', '#ffffff', '#3d8bd6', '#4ca36a'];
// 색종이: [x, y, 모양(s 별·r 네모·c 동그라미), 색]
const CONFETTI: [number, number, 's' | 'r' | 'c', string][] = [
  [30, 40, 'r', '#f2b33d'],
  [72, 22, 'c', '#f6a5b5'],
  [346, 30, 's', '#f2b33d'],
  [372, 76, 'c', '#9fd3c0'],
  [24, 112, 's', '#f6a5b5'],
  [86, 150, 'c', '#f2b33d'],
  [318, 150, 'r', '#9fd3c0'],
  [380, 196, 'c', '#f6a5b5'],
  [20, 222, 'r', '#e9503d'],
  [120, 238, 's', '#f2b33d'],
  [290, 238, 'c', '#e9503d'],
  [356, 250, 's', '#f6a5b5'],
];

const ease = (x: number) => {
  const c = Math.min(1, Math.max(0, x));
  return c * c * (3 - 2 * c);
};

// 양 셋의 자리. 발바닥(몸 좌표 y=72)이 앞 언덕(y≈432)에 닿게 둔다.
const MID_S = 1.05;
const MID_Y = 432 - 72 * MID_S;
const SIDE_S = 0.95;
const SIDE_Y = 432 - 72 * SIDE_S;
const XL = 112;
const XR = 288;
const at = (x: number, y: number, s: number, [lx, ly]: [number, number]): [number, number] => [
  x + lx * s,
  y + ly * s,
];
// 어깨동무 팔 네 짝: [어깨에서, 옆 양 어깨 위로]
const LINKS: [[number, number], [number, number]][] = [
  [at(XL, SIDE_Y, SIDE_S, SHOULDER), at(200, MID_Y, MID_S, [-SHOULDER[0] + 4, SHOULDER[1] - 8])],
  [
    at(200, MID_Y, MID_S, [-SHOULDER[0], SHOULDER[1]]),
    at(XL, SIDE_Y, SIDE_S, [SHOULDER[0] - 4, SHOULDER[1] - 8]),
  ],
  [at(200, MID_Y, MID_S, SHOULDER), at(XR, SIDE_Y, SIDE_S, [-SHOULDER[0] + 4, SHOULDER[1] - 8])],
  [
    at(XR, SIDE_Y, SIDE_S, [-SHOULDER[0], SHOULDER[1]]),
    at(200, MID_Y, MID_S, [SHOULDER[0] - 4, SHOULDER[1] - 8]),
  ],
];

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
  const sunY = 330 - 72 * rise;
  const dawn = started ? ease(t / (NY_RISE + 600)) : 0;
  const lit = (i: number) => (started ? ease((t - NY_RISE - i * 280) / 400) : 0);
  const chapel = started ? ease((t - NY_RISE - 1500) / 600) : 0;
  const open = full ? ease((t - NY_OPEN) / 700) : 0;
  const note = full ? ease((t - NY_NOTE) / 900) : 0;
  const sparkle = full ? Math.max(0, (t - NY_OPEN) / 2600) : 0;
  // 해가 거의 다 떴을 때 친구 양 둘이 양옆에서 달려온다. 다 모이면 춤을 춘다.
  const friends = started ? ease((t - NY_RISE + 400) / 1100) : 0;
  const dancing = friends >= 1;
  const xl = -70 + (XL + 70) * friends;
  const xr = 470 - (470 - XR) * friends;
  // 기도 쪽지 크기 — 새해 인사카드는 150자까지라(사장님 12-27) 글이 길면 쪽지를 키우고 글자를 줄인다
  const len = prayer.length;
  const H = len <= 60 ? 156 : len <= 100 ? 190 : 240;
  // 한글은 글자 폭이 넓어 같은 글자 수라도 더 작게, 라틴 문자는 2px 크게
  const fs = (len <= 40 ? 20 : len <= 80 ? 17 : 14.5) + (/[\uac00-\ud7a3]/.test(prayer) ? 0 : 2);

  // 2027 숫자는 처음부터 보이고, 해가 다 뜨면 한 번 통통 튄다
  const pop = started ? Math.sin(Math.min(1, Math.max(0, (t - NY_RISE + 300) / 600)) * Math.PI) : 0;

  return (
    <svg viewBox="0 0 400 470" role="group" aria-label={label} className="scene">
      <defs>
        <radialGradient id="nysun">
          <stop offset="0" stopColor="#fff4c4" />
          <stop offset=".55" stopColor="#ffc552" />
          <stop offset="1" stopColor="#ff8f4a" />
        </radialGradient>
        <radialGradient id="nyglow">
          <stop offset="0" stopColor="#fff1c9" stopOpacity=".7" />
          <stop offset="1" stopColor="#fff1c9" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="nypaper" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fffdf7" />
          <stop offset="1" stopColor="#fbefd9" />
        </linearGradient>
      </defs>

      {/* 바탕은 화면(.nyc)의 크림·연분홍이 그대로 비치게 비워 둔다 — 그림 칸 경계가 띠처럼 보이지 않게.
          해가 뜨면 가운데가 살짝 따뜻해진다. */}
      <circle cx="200" cy="262" r="190" fill="url(#nyglow)" opacity={dawn} />
      {/* 흩어진 색종이 — 처음부터 있고, 해가 뜨면 조금 더 또렷해진다 */}
      <g opacity={0.65 + 0.35 * dawn}>
        {CONFETTI.map(([x, y, kind, color]) =>
          kind === 's' ? (
            <path
              key={`${x}-${y}`}
              d={`M${x} ${y - 6} L${x + 1.6} ${y - 1.6} L${x + 6} ${y} L${x + 1.6} ${y + 1.6} L${x} ${y + 6} L${x - 1.6} ${y + 1.6} L${x - 6} ${y} L${x - 1.6} ${y - 1.6}z`}
              fill={color}
            />
          ) : kind === 'r' ? (
            <rect
              key={`${x}-${y}`}
              x={x - 3}
              y={y - 3}
              width="6"
              height="6"
              rx="1"
              fill={color}
              transform={`rotate(25 ${x} ${y})`}
            />
          ) : (
            <circle key={`${x}-${y}`} cx={x} cy={y} r="3.4" fill={color} />
          ),
        )}
      </g>

      {/* 해 — 양 뒤로 떠오른다. 누르기 전에는 둘레가 숨 쉬듯 빛난다 */}
      <circle
        cx="200"
        cy={sunY}
        r={62 + 22 * rise}
        fill="#ffe08a"
        opacity={0.28 + 0.14 * rise}
        className={started ? '' : 'halo'}
      />
      <circle cx="200" cy={sunY} r="42" fill="url(#nysun)" />

      {/* 2027 — 숫자라 6개 언어 모두 같다. 그림자 한 겹을 깔아 도톰하게 */}
      <g
        transform={`translate(200 ${(120 - 6 * pop).toFixed(1)}) scale(${(1 + 0.06 * pop).toFixed(3)})`}
        fontFamily="'Pretendard','Noto Sans KR',system-ui,sans-serif"
        fontWeight="900"
        fontSize="92"
        textAnchor="middle"
        letterSpacing="2"
      >
        <text x="0" y="5" fill="#f7b9a6">
          2027
        </text>
        <text x="0" y="0" fill="#e9503d">
          2027
        </text>
      </g>

      {/* 색동 깃발 줄 — 해가 뜨면 왼쪽부터 하나씩 펴진다(성탄 카드의 불 켜지는 자리) */}
      <path d="M14 158 Q200 206 386 158" fill="none" stroke="#b88b6a" strokeWidth="1.4" />
      {FLAGS.map(([x, y], i) => {
        const on = lit(i);
        return (
          <path
            key={x}
            d={`M${x - 10} ${y} L${x + 10} ${y} L${x} ${y + 16 + 6 * on}z`}
            fill={FLAG_COLORS[i % FLAG_COLORS.length]}
            stroke={FLAG_COLORS[i % FLAG_COLORS.length] === '#ffffff' ? '#e8cbb8' : 'none'}
            strokeWidth="1"
            opacity={0.35 + 0.65 * on}
          />
        );
      })}

      {/* 먼 산(연한 민트), 가운데 언덕, 앞 언덕 */}
      <path
        d="M0 318 L50 290 L92 306 L150 272 L210 304 L262 280 L318 300 L360 284 L400 298 V470 H0z"
        fill="#d4ebd6"
      />
      <path d="M0 352 Q90 318 180 340 T400 336 V470 H0z" fill="#a6d496" />
      <path d="M0 404 Q120 380 220 398 T400 392 V470 H0z" fill="#79bb7f" />
      <path d="M0 440 Q140 426 260 436 T400 432 V470 H0z" fill="#64a86e" />

      {/* 언덕 위 작은 성당(일반적인 모양) */}
      <g transform="translate(62 344) scale(.8)">
        <rect
          x="-26"
          y="-4"
          width="52"
          height="40"
          fill="#fffaf2"
          stroke="#e8d6c2"
          strokeWidth="1"
        />
        <path d="M-32 -2 L0 -28 L32 -2z" fill="#c8553d" />
        <rect
          x="-5"
          y="-60"
          width="10"
          height="34"
          fill="#fffaf2"
          stroke="#e8d6c2"
          strokeWidth="1"
        />
        <path d="M-9 -60 L0 -70 L9 -60z" fill="#c8553d" />
        <rect x="-1.2" y="-86" width="2.4" height="16" fill="#e0a93a" />
        <rect x="-6" y="-81" width="12" height="2.4" fill="#e0a93a" />
        <rect x="-7" y="12" width="14" height="24" rx="7" fill="#8a5a44" />
        <rect x="-7" y="12" width="14" height="24" rx="7" fill="#ffc65a" opacity={chapel} />
        <rect x="-20" y="6" width="8" height="12" rx="4" fill="#9fc3e0" />
        <rect x="12" y="6" width="8" height="12" rx="4" fill="#9fc3e0" />
        <rect x="-20" y="6" width="8" height="12" rx="4" fill="#ffd27a" opacity={chapel} />
        <rect x="12" y="6" width="8" height="12" rx="4" fill="#ffd27a" opacity={chapel} />
      </g>

      {/* 오른쪽 소나무 — 둥근 잎 뭉치(직접 그림) */}
      <g transform="translate(356 392)">
        <path d="M-3 40 C-2 18 4 6 -6 -14 L2 -16 C10 4 6 20 6 40z" fill="#8b5a3c" />
        <path
          d="M0 -6 C10 -14 22 -12 26 -4"
          fill="none"
          stroke="#8b5a3c"
          strokeWidth="4"
          strokeLinecap="round"
        />
        <ellipse cx="-8" cy="-22" rx="24" ry="11" fill="#3f8a5a" />
        <ellipse cx="22" cy="-8" rx="18" ry="9" fill="#4b9a64" />
        <ellipse cx="-2" cy="-38" rx="17" ry="9" fill="#4b9a64" />
        <ellipse cx="-8" cy="-24" rx="14" ry="4" fill="#5cae73" />
      </g>

      {/* 아기 양 셋 — 해가 다 뜨면 양 옆에서 두 마리가 달려와 어깨동무를 하고 함께 춤춘다
          (2026-12-30 사장님: «해가 떠오르면서 양들이 3마리 모여서 어깨동무하고 서로 춤추는 재미난 웃음 코드»).
          모여드는 것은 시간표(t)로, 춤은 CSS 반복 애니메이션으로 한다(가볍고 끝없이 돈다).
          움직임 줄이기를 켠 기기는 셋이 어깨동무한 멈춘 그림으로 보인다(CSS 의 reduce). */}
      <g className={dancing ? 'trio dance' : 'trio'}>
        {friends > 0 && (
          <>
            <g
              transform={`translate(${xl.toFixed(1)} ${SIDE_Y}) scale(${SIDE_S})`}
              className="kickA"
            >
              <StandingSheep
                armL={dancing ? 'up' : 'down'}
                armR={dancing ? 'none' : 'down'}
                blink={dancing}
                smile={dancing}
                look={0.3}
              />
            </g>
            <g
              transform={`translate(${xr.toFixed(1)} ${SIDE_Y}) scale(${SIDE_S})`}
              className="kickA"
            >
              <StandingSheep
                armL={dancing ? 'none' : 'down'}
                armR={dancing ? 'up' : 'down'}
                blink={dancing}
                smile={dancing}
                look={0.3}
              />
            </g>
          </>
        )}
        <g transform={`translate(200 ${MID_Y}) scale(${MID_S})`} className="kickB">
          <StandingSheep
            armL={dancing ? 'none' : 'down'}
            armR={dancing ? 'none' : 'down'}
            blink={dancing || (started && t % 3200 < 160)}
            smile={dancing}
            look={dancing ? 0.3 : rise}
          />
        </g>
        {/* 어깨동무 — 앞다리를 옆 양의 어깨에 건다(둘씩 엇갈려). 몸보다 위에 그려야 어깨에 얹힌 게 보인다 */}
        {dancing &&
          LINKS.map(([from, to], i) => <WoolArm key={i} from={from} to={to} bend={-20} />)}
        {/* 흥이 나서 떠오르는 음표 */}
        {dancing && (
          <g className="notes" fill="#e9503d" fontSize="22" fontWeight="700">
            <text x="112" y="262" className="note n1">
              ♪
            </text>
            <text x="278" y="258" className="note n2">
              ♫
            </text>
            <text x="200" y="246" className="note n3">
              ♪
            </text>
          </g>
        )}
      </g>

      {/* 복주머니 */}
      <g transform="translate(318 426) scale(.72)">
        <ellipse cx="0" cy="34" rx="58" ry="8" fill="#5a3a2a" opacity=".18" />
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
        <g fill="#f2b33d">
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
          transform={`translate(${(318 - 118 * note).toFixed(1)} ${(410 - 148 * note).toFixed(1)}) scale(${(0.3 + 0.7 * note).toFixed(3)})`}
        >
          <circle r={H / 2 + 50} fill="#ffe08a" opacity={0.18} />
          <rect
            x="-146"
            y={-H / 2 + 6}
            width="300"
            height={H}
            rx="10"
            fill="#c8553d"
            opacity=".12"
          />
          <rect
            x="-150"
            y={-H / 2}
            width="300"
            height={H}
            rx="10"
            fill="url(#nypaper)"
            stroke="#e8c9a8"
            strokeWidth="1.5"
          />
          <rect x="-150" y={-H / 2} width="300" height="10" rx="5" fill="#e9503d" />
          <foreignObject x="-136" y={-H / 2 + 16} width="272" height={H - 28}>
            <div
              style={{
                height: H - 28,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                textAlign: 'center',
                opacity: ease((note - 0.4) / 0.6),
                color: '#4a2c1c',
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
      {/* 누르는 곳 — 양과 해 둘레를 넉넉히(손가락), 언덕·깃발보다 위에 */}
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
          <circle cx="200" cy="360" r="84" fill="transparent" />
        </g>
      )}
    </svg>
  );
}
