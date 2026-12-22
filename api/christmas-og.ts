/**
 * `/api/christmas-og?n=이름` — 성탄 카드 공유 미리보기 그림(1200×630). 별·트리·선물상자는 직접 그린 도형이다.
 * 글은 우리가 정한 문구 + 걸러진 이름뿐이다(기도 내용은 받지도 않는다).
 */
import { ImageResponse } from '@vercel/og';
import type { ReactElement } from 'react';
import { cleanName, DEFAULT_NAME } from '../src/features/christmas-card/name.ts';

type Node = { type: string; props: Record<string, unknown> };
const el = (type: string, style: Record<string, unknown>, children?: unknown): Node => ({
  type,
  props: { style, children },
});
const box = (style: Record<string, unknown>) => el('div', { position: 'absolute', ...style });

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
  const raw = new URL(req.url).searchParams.get('n');
  const name = raw ? cleanName(raw) : '';
  const named = name && name !== DEFAULT_NAME;
  const line1 = named ? `${name} 님이` : '성탄 별이';
  const line2 = named ? '기도 선물을 보냈어요' : '기다리고 있어요';
  const sub = named ? '선물상자를 열어 보세요' : '별을 눌러 불을 켜 보세요';
  const brand = 'Visit Holy Korea · visitholykorea.com';
  const font = await loadFont(`${line1}${line2}${sub}${brand}·`);

  const bulbs: [number, number, string][] = [
    [930, 215, '#ff6b5e'],
    [895, 290, '#ffd35e'],
    [975, 295, '#7bd6ff'],
    [855, 370, '#7bd6ff'],
    [930, 365, '#ff6b5e'],
    [1010, 375, '#ffd35e'],
    [825, 430, '#ffd35e'],
    [900, 440, '#7bd6ff'],
    [965, 435, '#ff6b5e'],
    [1040, 430, '#7bd6ff'],
  ];

  const root = el(
    'div',
    {
      position: 'relative',
      display: 'flex',
      width: '100%',
      height: '100%',
      background: 'linear-gradient(#08122b, #1b2f63)',
      color: '#f4f1e8',
      fontFamily: font ? 'NotoSerifKR' : 'serif',
    },
    [
      // 트리·별(SVG — 직접 그린 도형)
      el('svg', { position: 'absolute', left: 740, top: 60, width: 380, height: 560 }, null) && {
        type: 'svg',
        props: {
          width: 380,
          height: 560,
          viewBox: '0 0 380 560',
          style: { position: 'absolute', left: 740, top: 40 },
          children: [
            { type: 'circle', props: { cx: 190, cy: 70, r: 52, fill: 'rgba(255,211,94,0.28)' } },
            {
              type: 'path',
              props: {
                d: 'M190 40l9 20 22 3-16 15 4 22-19-11-19 11 4-22-16-15 22-3z',
                fill: '#ffe27a',
              },
            },
            {
              type: 'path',
              props: {
                d: 'M190 100l62 110h-30l76 100h-52l66 110H48l66-110H62l76-100h-30z',
                fill: '#14532d',
              },
            },
            {
              type: 'path',
              props: {
                d: 'M190 125l44 84h-22l58 82H110l58-82h-22z',
                fill: '#1d7a43',
                opacity: 0.6,
              },
            },
            { type: 'rect', props: { x: 170, y: 455, width: 40, height: 50, fill: '#6b4a2e' } },
            ...bulbs.map(([x, y, c]) => ({
              type: 'circle',
              props: { cx: x - 740, cy: y - 40, r: 10, fill: c },
            })),
          ],
        },
      },
      // 선물상자
      box({ left: 600, top: 470, width: 150, height: 110, background: '#b3202f' }),
      box({ left: 662, top: 470, width: 26, height: 110, background: '#ffd35e' }),
      box({ left: 588, top: 440, width: 174, height: 36, background: '#cf2a3b' }),
      box({ left: 662, top: 440, width: 26, height: 36, background: '#ffd35e' }),
      // 글
      el(
        'div',
        { position: 'absolute', left: 80, top: 150, display: 'flex', flexDirection: 'column' },
        [
          el('div', { fontSize: 74, fontWeight: 700, lineHeight: 1.2, display: 'flex' }, line1),
          el('div', { fontSize: 74, fontWeight: 700, lineHeight: 1.2, display: 'flex' }, line2),
          el('div', { marginTop: 28, fontSize: 40, color: '#e8c86a', display: 'flex' }, sub),
        ],
      ),
      el(
        'div',
        { position: 'absolute', left: 80, top: 560, fontSize: 26, opacity: 0.7, display: 'flex' },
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
