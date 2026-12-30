import { useId, type ReactNode } from 'react';

/**
 * 홈 «소식 · 세례명 · 퀴즈» 카드 그림(사장님 2026-12-26).
 *
 * 1차(선 아이콘)를 보고 «이런 느낌인데 더 멋진 그림으로, 벤치마킹해서» — 참고는 대학 누리집의 소식 카드:
 * 칸을 꽉 채우는 장면, 깊은 배경색과 빛, 주제 사물 하나를 크게 두는 구도, 포스터 같은 강한 색면, 짙은 바탕에 금 장식.
 * 분위기와 구도만 참고했고 그림은 모두 직접 그린 SVG 다(남의 그림·사진·로고 없음).
 *
 * 세 가지 모양(밤빛 장면 · 포스터 색면 · 금 장식)을 만들어 비교했고, 사이트 남색과 맞고 폰에서 가장 잘 읽히는
 * «밤빛 장면»만 남겼다(2026-12-30). 지운 두 모양은 PR #322 의 커밋 b0cd5f0 에 있다.
 * 그림 안에 글자를 넣지 않는다 — 6개 언어 화면에서 똑같이 읽히게.
 * 가톨릭 표현: 십자가는 라틴 십자가(세로가 긴 꼴)만, 성인은 둥근 후광으로만. 십자가가 아닌 곳에는 «+» 모양을 쓰지 않는다.
 */
export type ArtTopic = 'news' | 'baptism' | 'quiz';

const NAVY = '#1f2f55';
const GOLD = '#d4a017';
const GOLD_LIGHT = '#f2c84b';

/** 그라데이션 id 는 카드마다 달라야 한다(같은 화면에 그림이 여러 장). useId 의 «:» 는 url(#…) 에서 깨질 수 있어 뺀다. */
function useSvgId() {
  return useId().replace(/[^a-zA-Z0-9_-]/g, '');
}

function Scene({ children }: { children: ReactNode }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 400 300"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden
      focusable="false"
    >
      {children}
    </svg>
  );
}

/** 0~1 사이 고정 난수 — 별·빛 알갱이 자리가 그릴 때마다 바뀌지 않게 */
function seeded(n: number) {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}
function dots(count: number, seed: number, area: [number, number, number, number]) {
  const [x0, y0, w, h] = area;
  return Array.from({ length: count }, (_, i) => ({
    x: x0 + seeded(seed + i * 3) * w,
    y: y0 + seeded(seed + i * 3 + 1) * h,
    r: 0.6 + seeded(seed + i * 3 + 2) * 1.6,
    o: 0.25 + seeded(seed + i * 7) * 0.65,
  }));
}

/** 라틴 십자가 — 세로 막대가 길고 가로 막대는 위쪽 1/3 */
function LatinCross({
  x,
  y,
  h,
  color,
  w = 2,
}: {
  x: number;
  y: number;
  h: number;
  color: string;
  w?: number;
}) {
  return (
    <path
      d={`M${x} ${y}v${h}M${x - h * 0.3} ${y + h * 0.3}h${h * 0.6}`}
      stroke={color}
      strokeWidth={w}
      strokeLinecap="round"
    />
  );
}

function NightNews() {
  const id = useSvgId();
  return (
    <Scene>
      <defs>
        <linearGradient id={`${id}sky`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#0a1228" />
          <stop offset="1" stopColor="#24386a" />
        </linearGradient>
        <radialGradient id={`${id}glow`} cx="0.42" cy="0.55" r="0.5">
          <stop offset="0" stopColor="#ffcf6b" stopOpacity="0.55" />
          <stop offset="1" stopColor="#ffcf6b" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${id}win`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff2c4" />
          <stop offset="1" stopColor="#f0a83a" />
        </linearGradient>
        <linearGradient id={`${id}ray`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffd98a" stopOpacity="0.45" />
          <stop offset="1" stopColor="#ffd98a" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={`${id}paper`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fffaf0" />
          <stop offset="1" stopColor="#e9dfc8" />
        </linearGradient>
      </defs>
      <rect width="400" height="300" fill={`url(#${id}sky)`} />
      {dots(46, 3, [0, 0, 400, 150]).map((d, i) => (
        <circle key={i} cx={d.x} cy={d.y} r={d.r * 0.8} fill="#fff" opacity={d.o * 0.8} />
      ))}
      <rect width="400" height="300" fill={`url(#${id}glow)`} />
      {/* 성당 — 가운데 종탑 하나와 양쪽 회랑 */}
      <g fill="#0b1328">
        <path d="M150 300V170l20-18 20 18v130Z" />
        <path d="M230 300V170l20-18 20 18v130Z" />
        <path d="M178 300V120l32-50 32 50v180Z" />
        <rect x="120" y="215" width="180" height="85" />
      </g>
      <LatinCross x={210} y={46} h={22} color={GOLD_LIGHT} w={3} />
      {/* 빛이 새는 창 */}
      <g fill={`url(#${id}win)`}>
        <path d="M200 175v-30a10 10 0 0 1 20 0v30Z" />
        <circle cx="210" cy="118" r="11" />
        <path d="M162 210v-18a8 8 0 0 1 16 0v18Z" />
        <path d="M242 210v-18a8 8 0 0 1 16 0v18Z" />
        <path d="M134 262v-16a6 6 0 0 1 12 0v16Z" />
        <path d="M274 262v-16a6 6 0 0 1 12 0v16Z" />
      </g>
      <path d="M210 107v22M199 118h22" stroke="#b8741f" strokeWidth="1.4" opacity="0.6" />
      {/* 문에서 쏟아지는 빛 */}
      <path d="M198 300v-36a12 12 0 0 1 24 0v36Z" fill={`url(#${id}win)`} />
      <path d="M198 300 150 300 205 262ZM222 300h48l-55-38Z" fill={`url(#${id}ray)`} />
      {/* 펼친 소식지 */}
      <g transform="translate(262 196) rotate(-9)">
        <rect x="6" y="8" width="118" height="84" rx="4" fill="#000" opacity="0.35" />
        <rect width="118" height="84" rx="4" fill={`url(#${id}paper)`} />
        <path d="M59 6v74" stroke="#d8cdb3" strokeWidth="1" />
        <rect x="9" y="10" width="42" height="26" rx="2" fill={NAVY} />
        <path
          d="M18 36v-10l12-9 12 9v10"
          fill="none"
          stroke={GOLD_LIGHT}
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <g stroke="#8a8170" strokeWidth="3" strokeLinecap="round">
          <path d="M10 46h40M10 55h36M10 64h40M10 73h28" />
          <path d="M68 13h40M68 22h32" stroke={NAVY} />
          <path d="M68 34h40M68 43h40M68 52h34M68 61h40M68 70h26" />
        </g>
      </g>
    </Scene>
  );
}

function NightBaptism() {
  const id = useSvgId();
  const rays = Array.from({ length: 36 }, (_, i) => i * 10);
  return (
    <Scene>
      <defs>
        <radialGradient id={`${id}bg`} cx="0.5" cy="0.42" r="0.75">
          <stop offset="0" stopColor="#3a2a0c" />
          <stop offset="0.55" stopColor="#17120a" />
          <stop offset="1" stopColor="#0b0906" />
        </radialGradient>
        <radialGradient id={`${id}halo`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#fff1b8" />
          <stop offset="0.45" stopColor={GOLD_LIGHT} />
          <stop offset="0.8" stopColor={GOLD} stopOpacity="0.7" />
          <stop offset="1" stopColor={GOLD} stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${id}rib`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fbf4e2" />
          <stop offset="1" stopColor="#e3d3ad" />
        </linearGradient>
      </defs>
      <rect width="400" height="300" fill={`url(#${id}bg)`} />
      {/* 후광에서 퍼지는 가는 빛줄기 */}
      <g stroke={GOLD_LIGHT} strokeWidth="1" opacity="0.28" transform="translate(200 104)">
        {rays.map((a) => (
          <path key={a} d="M0 -62V-150" transform={`rotate(${a})`} />
        ))}
      </g>
      <circle cx="200" cy="104" r="72" fill={`url(#${id}halo)`} opacity="0.9" />
      <circle cx="200" cy="104" r="56" fill="none" stroke="#fff3c8" strokeWidth="2" opacity="0.8" />
      <circle cx="200" cy="104" r="48" fill="none" stroke={GOLD} strokeWidth="1" opacity="0.7" />
      {/* 성인 — 머리와 어깨의 실루엣(가장자리에 후광 빛이 맺힌다) */}
      <g fill="#1a1309" stroke="#f7d978" strokeWidth="1.6" strokeOpacity="0.75">
        <path d="M112 300c4-72 42-118 88-118s84 46 88 118Z" />
        <circle cx="200" cy="138" r="30" />
      </g>
      {/* 이름 리본 — 글자 대신 금 장식 */}
      <g transform="translate(0 14)">
        <path d="M86 232 64 252l24 4-24 22 46-4Z" fill="#c9b78a" />
        <path d="M314 232l22 20-24 4 24 22-46-4Z" fill="#c9b78a" />
        <path d="M96 222c70-16 138-16 208 0v44c-70-16-138-16-208 0Z" fill={`url(#${id}rib)`} />
        <path d="M96 222c70-16 138-16 208 0" fill="none" stroke={GOLD} strokeWidth="2" />
        <path d="M96 266c70-16 138-16 208 0" fill="none" stroke={GOLD} strokeWidth="2" />
        <path
          d="M126 242c24-4 40-5 58-5M216 237c18 0 34 1 58 5"
          stroke="#8a7a52"
          strokeWidth="3"
          strokeLinecap="round"
        />
        <LatinCross x={200} y={228} h={22} color={GOLD} w={3} />
      </g>
      {dots(40, 11, [20, 10, 360, 200]).map((d, i) => (
        <circle key={i} cx={d.x} cy={d.y} r={d.r} fill={GOLD_LIGHT} opacity={d.o * 0.7} />
      ))}
    </Scene>
  );
}

const QUESTION_PATH = 'M160 108a42 42 0 1 1 61 37c-12 6-19 14-19 27v12';

function NightQuiz() {
  const id = useSvgId();
  return (
    <Scene>
      <defs>
        <linearGradient id={`${id}bg`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#081d18" />
          <stop offset="1" stopColor="#1e4d3b" />
        </linearGradient>
        <pattern id={`${id}dots`} width="7" height="7" patternUnits="userSpaceOnUse">
          <circle cx="3.5" cy="3.5" r="2.2" fill="#e9f7df" />
        </pattern>
        <filter id={`${id}blur`} x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="9" />
        </filter>
      </defs>
      <rect width="400" height="300" fill={`url(#${id}bg)`} />
      {/* 뒤쪽 큰 원 — 깊이감 */}
      <circle cx="320" cy="60" r="120" fill="#2c6a52" opacity="0.25" />
      <circle cx="70" cy="270" r="90" fill="#2c6a52" opacity="0.2" />
      {/* 물음표 — 빛 번짐 + 빛 알갱이 */}
      <path
        d={QUESTION_PATH}
        fill="none"
        stroke="#9fe0b8"
        strokeWidth="34"
        strokeLinecap="round"
        opacity="0.55"
        filter={`url(#${id}blur)`}
      />
      <circle cx="202" cy="222" r="17" fill="#9fe0b8" opacity="0.55" filter={`url(#${id}blur)`} />
      <path
        d={QUESTION_PATH}
        fill="none"
        stroke={`url(#${id}dots)`}
        strokeWidth="30"
        strokeLinecap="round"
      />
      <circle cx="202" cy="222" r="15" fill={`url(#${id}dots)`} />
      {/* 흩어지는 알갱이 */}
      {dots(70, 21, [40, 20, 330, 260]).map((d, i) => (
        <circle key={i} cx={d.x} cy={d.y} r={d.r} fill="#cdeedb" opacity={d.o * 0.55} />
      ))}
      {/* 정답 표시 */}
      <g transform="translate(300 196)">
        <circle r="30" fill={GOLD_LIGHT} />
        <circle r="30" fill="none" stroke="#fff3c8" strokeWidth="2" opacity="0.8" />
        <path
          d="m-13 1 9 9 17-18"
          fill="none"
          stroke="#173a2c"
          strokeWidth="6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>
    </Scene>
  );
}

const ART: Record<ArtTopic, () => ReactNode> = {
  news: NightNews,
  baptism: NightBaptism,
  quiz: NightQuiz,
};

/** 카드 그림 하나 */
export function FeatureArt({ topic }: { topic: ArtTopic }) {
  const Art = ART[topic];
  return <Art />;
}
