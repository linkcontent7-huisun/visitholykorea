import { useId, type ReactNode } from 'react';

/**
 * 홈 «소식 · 세례명 · 퀴즈» 카드 그림(사장님 2026-12-26).
 *
 * 1차(선 아이콘)를 보고 «이런 느낌인데 더 멋진 그림으로, 벤치마킹해서» — 참고는 대학 누리집의 소식 카드:
 * 칸을 꽉 채우는 장면, 깊은 배경색과 빛, 주제 사물 하나를 크게 두는 구도, 포스터 같은 강한 색면, 짙은 바탕에 금 장식.
 * 분위기와 구도만 참고했고 그림은 모두 직접 그린 SVG 다(남의 그림·사진·로고 없음).
 *
 * 세 가지 모양(`ArtStyle`)을 만들어 사장님이 고르게 했다. 고른 뒤 나머지 두 모양은 지운다.
 * 그림 안에 글자를 넣지 않는다 — 6개 언어 화면에서 똑같이 읽히게.
 * 가톨릭 표현: 십자가는 라틴 십자가(세로가 긴 꼴)만, 성인은 둥근 후광으로만. 십자가가 아닌 곳에는 «+» 모양을 쓰지 않는다.
 */
export type ArtStyle = 'night' | 'poster' | 'gold';
export type ArtTopic = 'news' | 'baptism' | 'quiz';

/** 지금 홈에 쓰는 모양 — 사장님이 고르면 이 값만 남긴다 */
export const HOME_ART_STYLE: ArtStyle = 'night';

const NAVY = '#1f2f55';
const GOLD = '#d4a017';
const GOLD_LIGHT = '#f2c84b';
const CREAM = '#f6f0e1';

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

/* ───────────────────────── 1안 «밤빛 장면» ───────────────────────── */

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

/* ───────────────────────── 2안 «포스터 색면» ───────────────────────── */

function PosterNews() {
  // 굵은 줄무늬로 그린 뾰족한 아치 창(고딕 창) — 노란 기둥 포스터처럼 같은 선을 겹쳐 그린다
  const arches = [0, 1, 2, 3, 4, 5];
  return (
    <Scene>
      <rect width="400" height="300" fill={NAVY} />
      <g fill="none" strokeLinecap="round">
        {arches.map((i) => {
          const w = 130 - i * 20;
          const top = 40 + i * 16;
          return (
            <path
              key={i}
              d={`M${200 - w / 2} 320V${top + w * 0.7}Q${200 - w / 2} ${top + w * 0.15} 200 ${top}Q${200 + w / 2} ${top + w * 0.15} ${200 + w / 2} ${top + w * 0.7}V320`}
              stroke={i % 2 === 0 ? GOLD_LIGHT : NAVY}
              strokeWidth="10"
            />
          );
        })}
      </g>
      <LatinCross x={200} y={8} h={26} color={GOLD_LIGHT} w={5} />
      {/* 소식지 띠 */}
      <g transform="translate(286 34) rotate(8)">
        <rect width="96" height="68" rx="3" fill={CREAM} />
        <rect x="8" y="9" width="34" height="22" fill={GOLD_LIGHT} />
        <g stroke={NAVY} strokeWidth="4" strokeLinecap="round">
          <path d="M50 13h36M50 24h28M10 42h76M10 54h60" />
        </g>
      </g>
      <g transform="translate(22 214) rotate(-6)">
        <circle cx="24" cy="24" r="24" fill={CREAM} />
        <path
          d="M14 30h20M16 30v-8a8 8 0 0 1 16 0v8"
          fill="none"
          stroke={NAVY}
          strokeWidth="3.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="24" cy="35" r="2.5" fill={NAVY} />
      </g>
    </Scene>
  );
}

function PosterBaptism() {
  const rings = [108, 92, 76];
  return (
    <Scene>
      <rect width="400" height="300" fill={GOLD_LIGHT} />
      {/* 후광 — 크림색 원판과 굵은 테 */}
      <circle cx="200" cy="112" r="62" fill={CREAM} />
      <g fill="none" stroke="#14110b">
        {rings.map((r, i) => (
          <circle key={r} cx="200" cy="112" r={r} strokeWidth={i === 0 ? 12 : 8} />
        ))}
      </g>
      {/* 성인 — 굵은 실루엣 */}
      <g fill="#14110b">
        <circle cx="200" cy="140" r="34" />
        <path d="M100 300c4-74 44-118 100-118s96 44 100 118Z" />
      </g>
      {/* 리본 띠 — 포스터의 굵은 곡선 */}
      <path
        d="M-10 250C80 200 150 300 240 252S360 196 410 230"
        fill="none"
        stroke={CREAM}
        strokeWidth="34"
        strokeLinecap="round"
      />
      <path
        d="M-10 250C80 200 150 300 240 252S360 196 410 230"
        fill="none"
        stroke="#14110b"
        strokeWidth="3"
        strokeDasharray="1 12"
        strokeLinecap="round"
      />
      <LatinCross x={334} y={30} h={44} color="#14110b" w={9} />
    </Scene>
  );
}

function PosterQuiz() {
  const widths = [58, 46, 34, 22, 10];
  return (
    <Scene>
      <rect width="400" height="300" fill="#2f5a45" />
      <rect x="0" y="210" width="400" height="90" fill="#24493a" />
      <g fill="none" strokeLinecap="round">
        {widths.map((w, i) => (
          <path
            key={w}
            d={QUESTION_PATH}
            stroke={i % 2 === 0 ? CREAM : '#2f5a45'}
            strokeWidth={w}
          />
        ))}
      </g>
      {[30, 20, 10].map((r, i) => (
        <circle key={r} cx="202" cy="232" r={r} fill={i % 2 === 0 ? CREAM : '#2f5a45'} />
      ))}
      <g transform="translate(316 74)">
        <circle r="34" fill={GOLD_LIGHT} />
        <path
          d="m-14 0 9 10 19-20"
          fill="none"
          stroke="#14110b"
          strokeWidth="8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>
      {/* 성지 자리 표시 */}
      <g transform="translate(76 196)">
        <path d="M0 34C-18 12-26 2-26-10a26 26 0 0 1 52 0C26 2 18 12 0 34Z" fill={GOLD_LIGHT} />
        <circle cy="-10" r="9" fill="#14110b" />
      </g>
    </Scene>
  );
}

/* ───────────────────────── 3안 «짙은 바탕 금 장식» ───────────────────────── */

function GoldFrame({ id }: { id: string }) {
  return (
    <>
      <defs>
        <radialGradient id={`${id}bg`} cx="0.5" cy="0.45" r="0.7">
          <stop offset="0" stopColor="#262a33" />
          <stop offset="1" stopColor="#111317" />
        </radialGradient>
        <linearGradient id={`${id}g`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#f7dc8a" />
          <stop offset="0.5" stopColor={GOLD} />
          <stop offset="1" stopColor="#f2c84b" />
        </linearGradient>
      </defs>
      <rect width="400" height="300" fill={`url(#${id}bg)`} />
      {/* 위·아래 장식선 — 끝은 마름모(«+» 모양은 쓰지 않는다) */}
      <g stroke={`url(#${id}g)`} strokeWidth="1.2" fill="none">
        <path d="M60 30h280M60 270h280" />
        <path
          d="M52 30l8-6 8 6-8 6ZM332 30l8-6 8 6-8 6ZM52 270l8-6 8 6-8 6ZM332 270l8-6 8 6-8 6Z"
          fill={`url(#${id}g)`}
        />
        <rect x="20" y="14" width="360" height="272" rx="6" opacity="0.35" />
      </g>
    </>
  );
}

function GoldNews() {
  const id = useSvgId();
  const g = `url(#${id}g)`;
  return (
    <Scene>
      <GoldFrame id={id} />
      <g fill="none" stroke={g} strokeWidth="2.4" strokeLinejoin="round">
        {/* 고딕 창과 장미창 */}
        <path d="M150 250V130Q150 72 200 52Q250 72 250 130V250Z" />
        <path d="M162 250V134Q162 86 200 68Q238 86 238 134V250" strokeWidth="1.2" />
        <circle cx="200" cy="118" r="26" />
        <circle cx="200" cy="118" r="10" />
        {Array.from({ length: 8 }, (_, i) => (
          <path key={i} d="M200 108V92" transform={`rotate(${i * 45} 200 118)`} strokeWidth="1.2" />
        ))}
        <path d="M200 156v94M172 170v80M228 170v80" strokeWidth="1.2" />
        <path d="M172 170q0-14 14-14t14 14q0-14 14-14t14 14" strokeWidth="1.2" />
      </g>
      {/* 소식지와 종 */}
      <g fill="none" stroke={g} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect x="270" y="176" width="72" height="56" rx="3" />
        <path d="M280 190h22M280 200h52M280 210h52M280 220h36" strokeWidth="1.4" />
        <path d="M68 214h28M71 214v-14a11 11 0 0 1 22 0v14M78 220a4 4 0 0 0 8 0" />
        <path d="M102 196c3-5 3-10 0-15" strokeWidth="1.4" opacity="0.7" />
      </g>
      <circle cx="200" cy="40" r="2.5" fill={g} />
    </Scene>
  );
}

function GoldBaptism() {
  const id = useSvgId();
  const g = `url(#${id}g)`;
  return (
    <Scene>
      <GoldFrame id={id} />
      <g fill="none" stroke={g}>
        {[60, 52, 44].map((r, i) => (
          <circle key={r} cx="200" cy="100" r={r} strokeWidth={i === 0 ? 2.4 : 1} />
        ))}
        {Array.from({ length: 24 }, (_, i) => (
          <path key={i} d="M200 32v-8" transform={`rotate(${i * 15} 200 100)`} strokeWidth="1" />
        ))}
      </g>
      <circle cx="200" cy="100" r="44" fill={`url(#${id}g)`} opacity="0.16" />
      {/* 성인 실루엣 — 금 선 */}
      <g fill="#14161b" stroke={g} strokeWidth="2.2">
        <path d="M134 236c4-52 30-84 66-84s62 32 66 84Z" />
        <circle cx="200" cy="128" r="24" />
      </g>
      {/* 이름 리본 */}
      <g fill="#14161b" stroke={g} strokeWidth="2" strokeLinejoin="round">
        <path d="M110 222 92 236l18 6-18 14 36-2ZM290 222l18 14-18 6 18 14-36-2Z" />
        <path d="M118 214c54-12 110-12 164 0v32c-54-12-110-12-164 0Z" />
      </g>
      <path
        d="M146 232c18-3 30-4 42-4M212 228c12 0 24 1 42 4"
        stroke={g}
        strokeWidth="1.4"
        strokeLinecap="round"
      />
      <LatinCross x={200} y={220} h={18} color={GOLD_LIGHT} w={2.2} />
    </Scene>
  );
}

function GoldQuiz() {
  const id = useSvgId();
  const g = `url(#${id}g)`;
  return (
    <Scene>
      <GoldFrame id={id} />
      <g fill="none" stroke={g} strokeLinecap="round">
        <path d={QUESTION_PATH} strokeWidth="22" opacity="0.14" />
        <path d={QUESTION_PATH} strokeWidth="2.6" transform="translate(-6 0)" />
        <path d={QUESTION_PATH} strokeWidth="1.2" transform="translate(6 0)" />
      </g>
      <circle cx="202" cy="222" r="10" fill="none" stroke={g} strokeWidth="2.6" />
      <circle cx="202" cy="222" r="4" fill={g} />
      {/* 말풍선과 정답 */}
      <g fill="none" stroke={g} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round">
        <path d="M282 168h52a10 10 0 0 1 10 10v30a10 10 0 0 1-10 10h-30l-16 14v-14h-6a10 10 0 0 1-10-10v-30a10 10 0 0 1 10-10Z" />
        <path d="m296 194 9 9 18-18" strokeWidth="3" />
        <path
          d="M64 92h46a8 8 0 0 1 8 8v22a8 8 0 0 1-8 8H84l-12 10v-10h-8a8 8 0 0 1-8-8v-22a8 8 0 0 1 8-8Z"
          strokeWidth="1.4"
          opacity="0.7"
        />
      </g>
      <g fill={g} opacity="0.8">
        <circle cx="76" cy="111" r="2.5" />
        <circle cx="87" cy="111" r="2.5" />
        <circle cx="98" cy="111" r="2.5" />
      </g>
    </Scene>
  );
}

const ART: Record<ArtStyle, Record<ArtTopic, () => ReactNode>> = {
  night: { news: NightNews, baptism: NightBaptism, quiz: NightQuiz },
  poster: { news: PosterNews, baptism: PosterBaptism, quiz: PosterQuiz },
  gold: { news: GoldNews, baptism: GoldBaptism, quiz: GoldQuiz },
};

/** 카드 그림 하나. `style` 을 주지 않으면 지금 홈에 쓰는 모양 */
export function FeatureArt({
  topic,
  style = HOME_ART_STYLE,
}: {
  topic: ArtTopic;
  style?: ArtStyle;
}) {
  const Art = ART[style][topic];
  return <Art />;
}
