/**
 * `/api/newyear-og?l=언어&n=이름&g=1` — 새해 카드 공유 미리보기 그림(1200×630, 2026-12-27).
 * 12-27 저녁 사장님 «남색 대신 밝게»: 크림·연분홍 바탕, 붉은 2027, 해·민트 산·초록 언덕·소나무·작은 성당(일반 모양)·
 * 복주머니 — 모두 직접 그린 도형이다(보내 주신 블로그 그림은 분위기 참고만). 글은 우리가 정한 문구 + 걸러진 이름뿐.
 * 기도 글은 받지도 않는다.
 */
import { ImageResponse } from '@vercel/og';
import type { ReactElement } from 'react';
import { cleanName, DEFAULT_NAME } from './_lib/christmas-name.js';
import { langOf } from './_lib/card-lang.js';

type Node = { type: string; props: Record<string, unknown> };
const el = (type: string, style: Record<string, unknown>, children?: unknown): Node => ({
  type,
  props: { style, children },
});
const box = (style: Record<string, unknown>) => el('div', { position: 'absolute', ...style });

const c = (
  cx: number,
  cy: number,
  r: number,
  fill: string,
  extra: Record<string, unknown> = {},
) => ({
  type: 'circle',
  props: { cx, cy, r, fill, ...extra },
});
const e = (
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  fill: string,
  extra: Record<string, unknown> = {},
) => ({
  type: 'ellipse',
  props: { cx, cy, rx, ry, fill, ...extra },
});
const path = (d: string, fill: string, extra: Record<string, unknown> = {}) => ({
  type: 'path',
  props: { d, fill, ...extra },
});
/** 아기 양 도형 — src/features/greeting-card/Sheep.tsx 와 같은 좌표(서버 함수는 src 를 못 불러와 사본) */
const SHEEP = [
  ...[-26, -10, 10, 26].map((x) => ({
    type: 'rect',
    props: { x: x - 5, y: 30, width: 10, height: 26, rx: 5, fill: '#4a3a31' },
  })),
  e(0, 4, 46, 34, '#fbf7ee'),
  ...(
    [
      [-38, 2, 22],
      [-22, -16, 24],
      [0, -22, 25],
      [22, -16, 24],
      [38, 2, 22],
      [28, 20, 22],
      [0, 26, 25],
      [-28, 20, 22],
    ] as [number, number, number][]
  ).map(([x, y, r]) => c(x, y, r, '#fbf7ee', { stroke: '#e9dfca', strokeWidth: 1.5 })),
  e(0, 4, 40, 28, '#fbf7ee'),
  e(-27, -6, 13, 7, '#e7bfa3', { transform: 'rotate(-24 -27 -6)' }),
  e(27, -6, 13, 7, '#e7bfa3', { transform: 'rotate(24 27 -6)' }),
  e(0, 2, 20, 23, '#f7e3d1'),
  c(-9, -20, 9, '#fbf7ee'),
  c(9, -20, 9, '#fbf7ee'),
  c(0, -25, 9, '#fbf7ee'),
  e(-7, -3, 3.6, 4.6, '#3a2a22'),
  e(7, -3, 3.6, 4.6, '#3a2a22'),
  c(-6, -4.6, 1.3, '#fff'),
  c(8, -4.6, 1.3, '#fff'),
  c(-13, 9, 4, '#f4a6a0'),
  c(13, 9, 4, '#f4a6a0'),
  e(0, 9, 3, 2, '#c98c7a'),
  path('M-4 13 q4 4 8 0', 'none', { stroke: '#a8705f', strokeWidth: 1.6 }),
  path('M-18 21 Q0 30 18 21 L18 28 Q0 37 -18 28z', '#c4323f'),
  path('M8 27 l7 15 l-9 -2z', '#c4323f'),
];

const LINES = {
  ko: {
    a: '{name} 님이',
    b: '새해 기도를 보냈어요',
    anonA: '새해 기도가',
    anonB: '도착했어요',
    emptyA: '근하신년',
    emptyB: '새해 복 많이 받으세요',
    sub: '복주머니를 열어 보세요',
    subEmpty: '아기 양을 눌러 새해 인사를 보내 보세요',
  },
  en: {
    a: '{name} sent you',
    b: 'a New Year prayer',
    anonA: 'A New Year prayer',
    anonB: 'has arrived',
    emptyA: 'Happy',
    emptyB: 'New Year',
    sub: 'Open the lucky pouch',
    subEmpty: 'Tap the little lamb to send New Year wishes',
  },
  es: {
    a: '{name} te envió',
    b: 'una oración de Año Nuevo',
    anonA: 'Ha llegado',
    anonB: 'una oración de Año Nuevo',
    emptyA: 'Feliz',
    emptyB: 'Año Nuevo',
    sub: 'Abre la bolsita de la suerte',
    subEmpty: 'Toca el corderito y envía tus felicitaciones',
  },
  fr: {
    a: '{name} vous envoie',
    b: 'une prière du Nouvel An',
    anonA: 'Une prière',
    anonB: 'du Nouvel An est arrivée',
    emptyA: 'Bonne',
    emptyB: 'année',
    sub: 'Ouvrez la bourse porte-bonheur',
    subEmpty: 'Touchez le petit agneau pour envoyer vos vœux',
  },
  pt: {
    a: '{name} enviou',
    b: 'uma oração de Ano Novo',
    anonA: 'Chegou uma',
    anonB: 'oração de Ano Novo',
    emptyA: 'Feliz',
    emptyB: 'Ano Novo',
    sub: 'Abra a bolsinha da sorte',
    subEmpty: 'Toque no cordeirinho e envie felicitações',
  },
  it: {
    a: '{name} ti ha inviato',
    b: 'una preghiera di Capodanno',
    anonA: 'È arrivata una',
    anonB: 'preghiera di Capodanno',
    emptyA: 'Buon',
    emptyB: 'anno',
    sub: 'Apri il sacchetto portafortuna',
    subEmpty: 'Tocca l’agnellino e invia i tuoi auguri',
  },
} as const;

async function loadFont(
  text: string,
  family = 'Noto+Serif+KR:wght@700',
): Promise<ArrayBuffer | null> {
  try {
    const css = await (
      await fetch(
        `https://fonts.googleapis.com/css2?family=${family}&text=${encodeURIComponent(text)}`,
      )
    ).text();
    const src = /src: url\((.+?)\) format\('(opentype|truetype)'\)/.exec(css)?.[1];
    if (!src) return null;
    const res = await fetch(src);
    return res.ok ? await res.arrayBuffer() : null;
  } catch {
    return null;
  }
}

export async function GET(req: Request): Promise<Response> {
  const q = new URL(req.url).searchParams;
  const lang = langOf(q.get('l'));
  const raw = q.get('n');
  const name = raw ? cleanName(raw) : '';
  const named = !!name && name !== DEFAULT_NAME;
  const gift = q.get('g') === '1';
  const L = LINES[lang];
  const line1 = named ? L.a.replace('{name}', name) : gift ? L.anonA : L.emptyA;
  const line2 = named ? L.b : gift ? L.anonB : L.emptyB;
  const sub = gift ? L.sub : L.subEmpty;
  const brand = 'Visit Holy Korea · visitholykorea.com';
  const [font, numFont] = await Promise.all([
    loadFont(`${line1}${line2}${sub}${brand}·福`),
    loadFont('2027', 'Noto+Sans+KR:wght@900'),
  ]);
  // 한글은 글자 폭이 넓어 9자를 넘으면 줄인다(«새해 기도를 보냈어요» 11자가 72px 에서 두 줄로 꺾였다)
  const longest = Math.max(line1.length, line2.length);
  const big = lang === 'ko' ? (longest > 9 ? 56 : 72) : longest > 16 ? 58 : 72;

  // 바탕 그림(해·산·언덕·소나무·성당·색종이) — svg 한 장
  const confetti: [number, number, string][] = [
    [640, 60, '#f2b33d'],
    [700, 250, '#f6a5b5'],
    [1160, 70, '#9fd3c0'],
    [1170, 250, '#f6a5b5'],
    [600, 330, '#e9503d'],
    [1130, 330, '#f2b33d'],
    [60, 60, '#f6a5b5'],
    [520, 40, '#9fd3c0'],
  ];
  const scenery = {
    type: 'svg',
    props: {
      width: 1200,
      height: 630,
      viewBox: '0 0 1200 630',
      style: { position: 'absolute', left: 0, top: 0 },
      children: [
        ...confetti.map(([x, y, f]) => c(x, y, 7, f)),
        // 해와 둘레
        c(910, 380, 150, '#ffe08a', { opacity: 0.45 }),
        c(910, 380, 96, '#ffbf52'),
        c(910, 380, 70, '#ffd56e'),
        // 먼 산(민트)
        path(
          'M0 470 L120 420 L230 450 L360 396 L480 440 L600 404 L720 440 L840 410 L960 446 L1080 412 L1200 436 V630 H0z',
          '#d4ebd6',
        ),
        path('M0 520 Q260 470 560 500 T1200 494 V630 H0z', '#a6d496'),
        path('M0 580 Q300 548 640 568 T1200 560 V630 H0z', '#79bb7f'),
        // 작은 성당(일반 모양)
        { type: 'rect', props: { x: 640, y: 446, width: 70, height: 54, fill: '#fffaf2' } },
        path('M630 450 L675 414 L720 450z', '#c8553d'),
        { type: 'rect', props: { x: 668, y: 372, width: 14, height: 44, fill: '#fffaf2' } },
        path('M662 372 L675 356 L688 372z', '#c8553d'),
        { type: 'rect', props: { x: 673, y: 330, width: 4, height: 26, fill: '#e0a93a' } },
        { type: 'rect', props: { x: 665, y: 338, width: 20, height: 4, fill: '#e0a93a' } },
        { type: 'rect', props: { x: 665, y: 466, width: 20, height: 34, rx: 10, fill: '#ffc65a' } },
        // 소나무(둥근 잎 뭉치)
        path(
          'M1124 600 C1126 560 1134 540 1118 500 L1130 496 C1144 534 1138 562 1138 600z',
          '#8b5a3c',
        ),
        e(1112, 470, 52, 22, '#3f8a5a'),
        e(1166, 498, 38, 18, '#4b9a64'),
        e(1124, 440, 36, 18, '#4b9a64'),
      ],
    },
  };

  const root = el(
    'div',
    {
      position: 'relative',
      display: 'flex',
      width: '100%',
      height: '100%',
      background: 'linear-gradient(#fff7ec, #ffe9e2 60%, #fddcd3)',
      color: '#3b2a20',
      fontFamily: font ? 'NotoSerifKR' : 'serif',
    },
    [
      scenery,
      // 2027 — 붉은 숫자, 그림자 한 겹
      el(
        'div',
        {
          position: 'absolute',
          left: 650,
          top: 46,
          width: 520,
          display: 'flex',
          justifyContent: 'center',
          fontFamily: numFont ? 'NotoSansKR' : 'sans-serif',
          fontWeight: 900,
          fontSize: 176,
          lineHeight: 1,
          color: '#f7b9a6',
        },
        '2027',
      ),
      el(
        'div',
        {
          position: 'absolute',
          left: 650,
          top: 38,
          width: 520,
          display: 'flex',
          justifyContent: 'center',
          fontFamily: numFont ? 'NotoSansKR' : 'sans-serif',
          fontWeight: 900,
          fontSize: 176,
          lineHeight: 1,
          color: '#e9503d',
        },
        '2027',
      ),
      // 아기 양(2027 정미년 양띠) — 직접 그린 원·타원(화면의 Sheep.tsx 와 같은 모양)
      {
        type: 'svg',
        props: {
          width: 300,
          height: 266,
          viewBox: '-65 -50 130 120',
          style: { position: 'absolute', left: 760, top: 330 },
          children: SHEEP,
        },
      },
      // 복주머니
      box({
        left: 1010,
        top: 520,
        width: 104,
        height: 84,
        borderRadius: 42,
        background: '#e9503d',
      }),
      box({ left: 1030, top: 506, width: 64, height: 22, borderRadius: 11, background: '#f0705c' }),
      box({ left: 1026, top: 524, width: 72, height: 8, borderRadius: 4, background: '#f2b33d' }),
      el(
        'div',
        {
          position: 'absolute',
          left: 1037,
          top: 540,
          width: 50,
          fontSize: 30,
          color: '#fff1c9',
          display: 'flex',
          justifyContent: 'center',
        },
        '福',
      ),
      // 글
      el(
        'div',
        {
          position: 'absolute',
          left: 70,
          top: 120,
          width: 600,
          display: 'flex',
          flexDirection: 'column',
        },
        [
          el('div', { fontSize: big, fontWeight: 700, lineHeight: 1.2, display: 'flex' }, line1),
          el('div', { fontSize: big, fontWeight: 700, lineHeight: 1.2, display: 'flex' }, line2),
          el('div', { marginTop: 26, fontSize: 34, color: '#c8553d', display: 'flex' }, sub),
        ],
      ),
      el(
        'div',
        {
          position: 'absolute',
          left: 70,
          top: 566,
          fontSize: 26,
          color: '#3b2a20',
          opacity: 0.75,
          display: 'flex',
        },
        brand,
      ),
    ],
  );

  return new ImageResponse(root as unknown as ReactElement, {
    width: 1200,
    height: 630,
    fonts: [
      ...(font
        ? [{ name: 'NotoSerifKR', data: font, weight: 700 as const, style: 'normal' as const }]
        : []),
      ...(numFont
        ? [{ name: 'NotoSansKR', data: numFont, weight: 900 as const, style: 'normal' as const }]
        : []),
    ],
    headers: { 'cache-control': 'public, max-age=86400, s-maxage=86400' },
  });
}
