/**
 * `/api/christmas-card?n=이름&p=기도` — 성탄 카드를 «보내기»로 보낸 링크의 도착 페이지. (2026-12-22 사장님)
 *
 * 메신저(카카오톡 등)는 이 페이지의 meta 로 큰 미리보기 그림과 제목·한 줄 설명을 띄운다.
 * 기도 내용은 미리보기에 절대 싣지 않는다 — 링크를 연 사람만 선물상자를 열어 본다. 이름도 걸러진 값만 쓴다.
 * 사람이 열면 곧바로 `/christmas?...`(앱 화면)로 옮겨 간다. 데이터베이스는 읽지 않는다.
 */
import { cleanName, cleanPrayer, DEFAULT_NAME, unpackCard } from './_lib/christmas-name.js';

const SITE = 'https://www.visitholykorea.com';
const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** 서버에 담긴 선물(/g/코드)에서 이름만 읽는다 — 미리보기에는 기도 글을 싣지 않는다. 안 되면 null. */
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
  // 새 짧은 링크(`/c/<코드>` → d) 와 예전 긴 링크(n·p) 를 모두 읽는다 — 이미 보낸 링크도 계속 열린다
  const g = q.get('g');
  const gName = g ? await giftName(g) : null; // null: 서버에 없거나 아직 저장 기능이 안 켜짐
  const d = q.get('d');
  const packed = unpackCard(d);
  const rawName = g ? (gName ?? '') : d ? packed.name : q.get('n');
  const rawPrayer = d ? packed.prayer : g ? '' : q.get('p');
  const name = cleanName(rawName);
  // 서버에 담긴 선물은 기도 글을 여기서 읽지 않는다 — 있으면(이름을 읽었으면) 선물이 있는 것으로 본다
  const hasPrayer = g ? gName !== null : cleanPrayer(rawPrayer) !== '';
  const from = (q.get('from') ?? 'kakao').replace(/[^a-z]/g, '').slice(0, 10) || 'kakao';

  const title = hasPrayer
    ? name === DEFAULT_NAME
      ? '기도 선물이 도착했어요 🎁'
      : `${name} 님이 기도 선물을 보냈어요 🎁`
    : '성탄 별이 기다리고 있어요 ⭐';
  const desc = hasPrayer
    ? '선물상자를 열어 기도를 확인해 보세요.'
    : '별을 누르면 트리에 불이 켜져요. 기도를 적어 선물상자에 담아 보내 보세요.';
  const image = `${SITE}/api/christmas-og?n=${encodeURIComponent(hasPrayer ? name : '')}`;

  const dest = new URLSearchParams();
  if (g) dest.set('g', g.replace(/[^0-9a-fA-F]/g, '').slice(0, 8));
  else {
    if (rawName) dest.set('n', rawName);
    if (rawPrayer) dest.set('p', rawPrayer);
  }
  dest.set('from', from);
  const target = `/christmas?${dest.toString()}`;
  const here = `${SITE}/api/christmas-card${name !== DEFAULT_NAME ? `?n=${encodeURIComponent(name)}` : ''}`; // 미리보기 주소에는 기도 글을 싣지 않는다

  const html = `<!doctype html>
<html lang="ko"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex">
<title>${esc(title)} | Visit Holy Korea</title>
<meta name="description" content="${esc(desc)}">
<meta property="og:type" content="website"><meta property="og:site_name" content="Visit Holy Korea">
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${esc(here)}"><meta property="og:image" content="${esc(image)}">
<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:image" content="${esc(image)}">
<meta http-equiv="refresh" content="0;url=${esc(target)}">
<style>body{margin:0;background:#14234d;color:#f4f1e8;font-family:sans-serif;display:flex;min-height:100vh;align-items:center;justify-content:center}a{color:#ffd35e}</style>
</head><body><p>🎄 <a href="${esc(target)}">성탄 카드 열기</a></p>
<script>location.replace(${JSON.stringify(target)})</script></body></html>`;

  return new Response(html, {
    status: 200,
    headers: {
      'content-type': 'text/html; charset=utf-8',
      'cache-control': 'public, max-age=300, s-maxage=3600',
    },
  });
}
