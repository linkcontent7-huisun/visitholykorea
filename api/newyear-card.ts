/**
 * `/api/newyear-card?g=코드&l=언어` — 새해 카드 짧은 링크(`/ny/코드`, `/ny/코드/언어`)의 도착 페이지 (2026-12-27).
 * 성탄 카드(`api/christmas-card.ts`)와 같은 방식이다: 메신저가 읽을 미리보기(제목·그림)만 만들고,
 * 사람이 열면 곧바로 `/newyear?g=코드` 로 옮긴다. 기도 글은 미리보기에 절대 싣지 않는다(이름만, 걸러서).
 * 미리보기 글의 언어는 보낸 사람 언어(l). 받은 사람이 연 화면은 그 사람 기기의 언어를 따른다.
 * 성탄 카드 파일은 건드리지 않았다 — 이미 보낸 성탄 링크가 그대로 열리게.
 */
import { langOf, type CardLang as Lang } from './_lib/card-lang.js';
import { cleanName, DEFAULT_NAME } from './_lib/christmas-name.js';

const SITE = 'https://www.visitholykorea.com';
const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** 미리보기 글 — {name} 자리에 걸러진 이름 */
const TEXT: Record<
  Lang,
  { named: string; anon: string; empty: string; desc: string; open: string }
> = {
  ko: {
    named: '{name} 님이 새해 기도를 보냈어요',
    anon: '새해 기도가 도착했어요',
    empty: '해 뜨는 언덕에서 새해 기도를 보내 보세요',
    desc: '복주머니를 열어 기도를 확인해 보세요.',
    open: '새해 카드 열기',
  },
  en: {
    named: '{name} sent you a New Year prayer',
    anon: 'A New Year prayer has arrived',
    empty: 'Send a New Year prayer from the sunrise hill',
    desc: 'Open the lucky pouch to read the prayer.',
    open: 'Open the New Year card',
  },
  es: {
    named: '{name} te envió una oración de Año Nuevo',
    anon: 'Ha llegado una oración de Año Nuevo',
    empty: 'Envía una oración de Año Nuevo desde la colina del amanecer',
    desc: 'Abre la bolsita de la suerte para leer la oración.',
    open: 'Abrir la tarjeta de Año Nuevo',
  },
  fr: {
    named: '{name} vous envoie une prière du Nouvel An',
    anon: 'Une prière du Nouvel An est arrivée',
    empty: 'Envoyez une prière du Nouvel An depuis la colline de l’aube',
    desc: 'Ouvrez la bourse porte-bonheur pour lire la prière.',
    open: 'Ouvrir la carte du Nouvel An',
  },
  pt: {
    named: '{name} enviou uma oração de Ano Novo',
    anon: 'Chegou uma oração de Ano Novo',
    empty: 'Envie uma oração de Ano Novo da colina do amanhecer',
    desc: 'Abra a bolsinha da sorte para ler a oração.',
    open: 'Abrir o cartão de Ano Novo',
  },
  it: {
    named: '{name} ti ha inviato una preghiera di Capodanno',
    anon: 'È arrivata una preghiera di Capodanno',
    empty: 'Invia una preghiera di Capodanno dalla collina dell’alba',
    desc: 'Apri il sacchetto portafortuna per leggere la preghiera.',
    open: 'Apri il biglietto di Capodanno',
  },
};

/** 서버에 담긴 카드에서 이름만 읽는다(성탄 카드와 같은 표·함수). 없거나 안 되면 null. */
async function giftName(code: string): Promise<string | null> {
  const base = process.env.VITE_SUPABASE_URL;
  const key = process.env.VITE_SUPABASE_ANON_KEY;
  if (!base || !key || !/^[0-9a-f]{8}$/i.test(code)) return null;
  try {
    const res = await fetch(`${base}/rest/v1/rpc/get_christmas_gift`, {
      method: 'POST',
      headers: { apikey: key, authorization: `Bearer ${key}`, 'content-type': 'application/json' },
      body: JSON.stringify({ p_code: code }),
    });
    if (!res.ok) return null;
    const rows = (await res.json()) as { name?: string }[];
    return rows[0] ? String(rows[0].name ?? '') : null;
  } catch {
    return null;
  }
}

export async function GET(req: Request): Promise<Response> {
  const q = new URL(req.url).searchParams;
  const g = (q.get('g') ?? '').replace(/[^0-9a-fA-F]/g, '').slice(0, 8);
  const lang = langOf(q.get('l'));
  const gName = g ? await giftName(g) : null;
  const name = cleanName(gName ?? '');
  const has = gName !== null;
  const tx = TEXT[lang];
  const title = !has
    ? tx.empty
    : name === DEFAULT_NAME
      ? tx.anon
      : tx.named.replace('{name}', name);
  const image = `${SITE}/api/newyear-og?l=${lang}${has && name !== DEFAULT_NAME ? `&n=${encodeURIComponent(name)}` : ''}${has ? '&g=1' : ''}`;
  const dest = new URLSearchParams({ from: 'kakao' });
  if (g) dest.set('g', g);
  const target = `/newyear?${dest.toString()}`;
  const here = `${SITE}/api/newyear-card?l=${lang}`; // 미리보기 주소에는 코드·기도를 싣지 않는다

  const html = `<!doctype html>
<html lang="${lang}"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex">
<title>${esc(title)} | Visit Holy Korea</title>
<meta name="description" content="${esc(tx.desc)}">
<meta property="og:type" content="website"><meta property="og:site_name" content="Visit Holy Korea">
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(tx.desc)}">
<meta property="og:url" content="${esc(here)}"><meta property="og:image" content="${esc(image)}">
<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:image" content="${esc(image)}">
<meta http-equiv="refresh" content="0;url=${esc(target)}">
<style>body{margin:0;background:#22305e;color:#f4f1e8;font-family:sans-serif;display:flex;min-height:100vh;align-items:center;justify-content:center}a{color:#ffd35e}</style>
</head><body><p><a href="${esc(target)}">${esc(tx.open)}</a></p>
<script>location.replace(${JSON.stringify(target)})</script></body></html>`;

  return new Response(html, {
    status: 200,
    headers: {
      'content-type': 'text/html; charset=utf-8',
      'cache-control': 'public, max-age=300, s-maxage=3600',
    },
  });
}
