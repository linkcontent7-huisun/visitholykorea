/**
 * `/api/newyear-og?l=언어&n=이름&g=1` — 새해 카드 공유 미리보기 그림(1200×630, 2026-12-27).
 * 해 뜨는 언덕·작은 성당(일반적인 모양)·초롱·복주머니는 직접 그린 도형이다. 글은 우리가 정한 문구 + 걸러진 이름뿐.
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

async function loadFont(text: string): Promise<ArrayBuffer | null> {
  try {
    const css = await (
      await fetch(
        `https://fonts.googleapis.com/css2?family=Noto+Serif+KR:wght@700&text=${encodeURIComponent(text)}`,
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
  const font = await loadFont(`${line1}${line2}${sub}${brand}·福`);
  // 한글은 글자 폭이 넓어 9자를 넘으면 줄인다(«새해 기도를 보냈어요» 11자가 72px 에서 두 줄로 꺾였다)
  const longest = Math.max(line1.length, line2.length);
  const big = lang === 'ko' ? (longest > 9 ? 56 : 72) : longest > 16 ? 58 : 72;

  const lanterns: [number, string][] = [
    [640, '#2e5fa8'],
    [760, '#c4323f'],
    [880, '#2e5fa8'],
    [1000, '#c4323f'],
    [1120, '#2e5fa8'],
  ];

  const root = el(
    'div',
    {
      position: 'relative',
      display: 'flex',
      width: '100%',
      height: '100%',
      background: 'linear-gradient(#2c467e, #c98a6a 62%, #ffd9a0)',
      color: '#fffaf0',
      fontFamily: font ? 'NotoSerifKR' : 'serif',
    },
    [
      // 해
      box({
        left: 790,
        top: 140,
        width: 240,
        height: 240,
        borderRadius: 120,
        background: 'rgba(255,214,107,0.35)',
      }),
      box({
        left: 830,
        top: 180,
        width: 160,
        height: 160,
        borderRadius: 80,
        background: '#ffcf5e',
      }),
      // 언덕
      box({
        left: -100,
        top: 430,
        width: 900,
        height: 400,
        borderRadius: 450,
        background: '#2b3f6b',
      }),
      box({
        left: 520,
        top: 410,
        width: 900,
        height: 400,
        borderRadius: 450,
        background: '#1b2a4c',
      }),
      // 작은 성당(일반 모양)
      box({ left: 1090, top: 330, width: 90, height: 80, background: '#f2ead8' }),
      box({ left: 1126, top: 270, width: 18, height: 60, background: '#f2ead8' }),
      box({ left: 1133, top: 236, width: 4, height: 34, background: '#e8c86a' }),
      box({ left: 1123, top: 246, width: 24, height: 4, background: '#e8c86a' }),
      box({ left: 1123, top: 360, width: 24, height: 50, borderRadius: 12, background: '#ffcf6b' }),
      // 지붕(삼각형)
      {
        type: 'svg',
        props: {
          width: 120,
          height: 40,
          viewBox: '0 0 120 40',
          style: { position: 'absolute', left: 1075, top: 296 },
          children: [{ type: 'path', props: { d: 'M0 40 L60 4 L120 40z', fill: '#8a3b2e' } }],
        },
      },
      // 초롱 줄과 초롱
      box({ left: 600, top: 70, width: 600, height: 3, background: '#5d4a36' }),
      ...lanterns.flatMap(([x, c]) => [
        box({ left: x + 16, top: 72, width: 3, height: 20, background: '#5d4a36' }),
        box({ left: x, top: 92, width: 36, height: 46, borderRadius: 14, background: c }),
        box({ left: x, top: 104, width: 36, height: 20, background: '#ffd98a' }),
      ]),
      // 아기 양(2027 정미년 양띠) — 직접 그린 원·타원(화면의 Sheep.tsx 와 같은 모양)
      {
        type: 'svg',
        props: {
          width: 260,
          height: 230,
          viewBox: '-65 -50 130 120',
          style: { position: 'absolute', left: 780, top: 330 },
          children: SHEEP,
        },
      },
      // 복주머니
      box({
        left: 1040,
        top: 510,
        width: 110,
        height: 88,
        borderRadius: 44,
        background: '#c4323f',
      }),
      box({ left: 1062, top: 496, width: 66, height: 22, borderRadius: 11, background: '#d84452' }),
      box({ left: 1058, top: 514, width: 74, height: 8, borderRadius: 4, background: '#2e5fa8' }),
      el(
        'div',
        {
          position: 'absolute',
          left: 1070,
          top: 532,
          width: 50,
          fontSize: 30,
          color: '#ffe6a6',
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
          top: 130,
          width: 640,
          display: 'flex',
          flexDirection: 'column',
        },
        [
          el('div', { fontSize: big, fontWeight: 700, lineHeight: 1.2, display: 'flex' }, line1),
          el('div', { fontSize: big, fontWeight: 700, lineHeight: 1.2, display: 'flex' }, line2),
          el('div', { marginTop: 26, fontSize: 36, color: '#ffe6a6', display: 'flex' }, sub),
        ],
      ),
      el(
        'div',
        { position: 'absolute', left: 70, top: 566, fontSize: 26, opacity: 0.8, display: 'flex' },
        brand,
      ),
    ],
  );

  return new ImageResponse(root as unknown as ReactElement, {
    width: 1200,
    height: 630,
    fonts: font ? [{ name: 'NotoSerifKR', data: font, weight: 700, style: 'normal' }] : [],
    headers: { 'cache-control': 'public, max-age=86400, s-maxage=86400' },
  });
}
