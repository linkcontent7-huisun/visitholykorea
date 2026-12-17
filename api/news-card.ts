/**
 * `/api/news-card?id=<소식 id>` — 「가톨릭 성지 소식」 한 건의 공유 카드 페이지. (2026-12-17 사장님)
 *
 * 소식 팝업의 «공유» 단추가 이 주소를 보낸다. 메신저는 아래 meta 로 카드 미리보기(그림·제목·요약)를 띄우고,
 * 받은 사람이 열면 소식 카드와 «비지트홀리코리아 열어보기» 단추가 나온다(세례명 카드 /card/… 와 같은 방식).
 * 소식은 매일 바뀌어 미리 만들 수 없으므로 공개된(published) 한 건을 그때그때 읽어 그린다.
 * 그림은 `/api/og` 가 제목·날짜·출처로 그린다. 읽기 전용 공개 키만 쓴다(쓰기 없음).
 */

const SITE = 'https://www.visitholykorea.com';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

interface Row {
  title: string;
  summary: string;
  source_name: string;
  source_url: string;
  published_on: string | null;
  event_start: string | null;
  event_end: string | null;
}

const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** 「2026-12-14」→「12월 14일」, 기간이면 「12월 19일 ~ 20일」 */
function koDate(start: string | null, end: string | null): string {
  if (!start) return '';
  const md = (iso: string) => ({ m: Number(iso.slice(5, 7)), d: Number(iso.slice(8, 10)) });
  const a = md(start);
  if (!end || end === start) return `${a.m}월 ${a.d}일`;
  const b = md(end);
  return a.m === b.m ? `${a.m}월 ${a.d}일 ~ ${b.d}일` : `${a.m}월 ${a.d}일 ~ ${b.m}월 ${b.d}일`;
}

const page = (status: number, html: string): Response =>
  new Response(html, {
    status,
    headers: {
      'content-type': 'text/html; charset=utf-8',
      // 소식이 바뀌거나 내려가도 5분 안에 반영
      'cache-control': status === 200 ? 'public, max-age=60, s-maxage=300' : 'no-store',
    },
  });

interface ListRow extends Row {
  kind: 'news' | 'schedule';
}

/** 서울 날짜 「2026-12-17」 — 팝업의 pickNewsCards 와 같은 «끝나지 않은 일정» 기준 */
const todayKst = () => new Date(Date.now() + 9 * 3600 * 1000).toISOString().slice(0, 10);

/** 팝업과 같은 규칙으로 두 묶음을 고른다: 새로 올라온 소식(최신 4) · 눈여겨볼 일정(끝나지 않은 가까운 날 4) */
function pick(all: ListRow[]) {
  const today = todayKst();
  const last = (n: ListRow) => n.event_end ?? n.event_start;
  const schedule = all
    .filter((n) => n.kind === 'schedule' && (last(n) ?? today) >= today)
    .sort((a, b) => (a.event_start ?? '').localeCompare(b.event_start ?? ''))
    .slice(0, 4);
  const news = all
    .filter((n) => n.kind === 'news')
    .sort((a, b) => (b.published_on ?? '').localeCompare(a.published_on ?? ''))
    .slice(0, 4);
  return { news, schedule };
}

const STYLE = `<style>
body{margin:0;background:#1f2f55;font-family:'Noto Serif KR',Georgia,serif;color:#1f2f55;display:flex;min-height:100vh;align-items:center;justify-content:center;padding:16px;box-sizing:border-box}
main{max-width:440px;width:100%;background:#f4f3ef;border:1px solid #d9d6cc;border-radius:16px;overflow:hidden}
.top{padding:20px 22px 8px;border-bottom:1px solid rgba(139,46,46,.3)}
.k{font-size:12px;font-weight:700;letter-spacing:.04em;color:#8b2e2e;margin:0}
h1{font-size:22px;line-height:1.35;margin:8px 0 6px}
h2{font-size:14px;color:#8b2e2e;margin:14px 22px 0}
.m{font-size:13px;font-weight:700;color:#8b2e2e;margin:0 0 12px}
.b{padding:16px 22px 8px;font-size:15px;line-height:1.7}
.b p{margin:0 0 12px}
.s{font-size:14px;color:#1f2f55}
ul{list-style:none;margin:0;padding:0 22px}
li{padding:10px 0;border-bottom:1px solid rgba(31,47,85,.1)}
li b{display:block;font-size:15px;line-height:1.4}
li i{display:block;font-style:normal;font-size:12px;font-weight:700;color:#8b2e2e;margin-top:2px}
li span{display:block;font-size:13px;line-height:1.55;margin-top:3px;color:rgba(31,47,85,.85)}
.go{display:block;margin:12px 22px 22px;padding:15px;border-radius:12px;background:#1f2f55;color:#f4f3ef;text-align:center;font-weight:700;font-size:16px;text-decoration:none}
</style>`;

/** 카드 전체(팝업의 «가톨릭 성지 소식») 공유 페이지 — 주소에 id 가 없을 때 */
async function cardPage(base: string | undefined, key: string | undefined): Promise<Response> {
  let rows: ListRow[] = [];
  if (base && key) {
    try {
      const url = `${base}/rest/v1/shrine_news?status=eq.published&select=kind,title,summary,source_name,source_url,published_on,event_start,event_end&order=published_on.desc.nullslast&limit=40`;
      const res = await fetch(url, { headers: { apikey: key, authorization: `Bearer ${key}` } });
      if (res.ok) rows = (await res.json()) as ListRow[];
    } catch {
      rows = [];
    }
  }
  const { news, schedule } = pick(rows);
  const here = `${SITE}/api/news-card`;
  const sub = `${koDate(todayKst(), null)} · 새 소식 ${news.length}건 · 일정 ${schedule.length}건`;
  const heads = [...news, ...schedule].map((n) => n.title);
  const title = '가톨릭 성지 소식';
  const desc = heads.slice(0, 3).join(' · ').slice(0, 110) || '원문을 확인한 가톨릭 성지 소식';
  const image = `${SITE}/api/og?title=${encodeURIComponent(title)}&sub=${encodeURIComponent(sub)}&lines=${encodeURIComponent(heads.slice(0, 4).join('|'))}`;
  const item = (n: ListRow, sched: boolean) => {
    const when = koDate(sched ? n.event_start : n.published_on, sched ? n.event_end : null);
    return `<li><b>${esc(n.title)}</b><i>${esc([when, n.source_name].filter(Boolean).join(' · '))}</i><span>${esc(n.summary.replace(/\s+/g, ' ').trim().slice(0, 90))}</span></li>`;
  };
  const block = (label: string, list: ListRow[], sched: boolean) =>
    list.length ? `<h2>${label}</h2><ul>${list.map((n) => item(n, sched)).join('')}</ul>` : '';
  return page(
    200,
    `<!doctype html>
<html lang="ko"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex">
<title>${title} | 비지트홀리코리아</title>
<meta name="description" content="${esc(desc)}">
<meta property="og:type" content="website"><meta property="og:site_name" content="비지트홀리코리아">
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${esc(here)}"><meta property="og:image" content="${esc(image)}">
<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:image" content="${esc(image)}">
${STYLE}</head><body><main>
<div class="top"><p class="k">VISITHOLYKOREA · 오늘의 성지 소식</p><h1>${title}</h1><p class="m">${esc(sub)}</p></div>
${block('새로 올라온 소식', news, false)}${block('눈여겨볼 일정', schedule, true)}
<a class="go" style="margin-top:18px" href="${SITE}/">비지트홀리코리아 열어보기</a>
</main></body></html>`,
  );
}

export async function GET(req: Request): Promise<Response> {
  const id = new URL(req.url).searchParams.get('id') ?? '';
  const base = process.env.VITE_SUPABASE_URL;
  const key = process.env.VITE_SUPABASE_ANON_KEY;
  if (!id) return cardPage(base, key); // id 가 없으면 카드 전체

  let row: Row | null = null;
  if (UUID.test(id) && base && key) {
    try {
      const url = `${base}/rest/v1/shrine_news?id=eq.${id}&status=eq.published&select=title,summary,source_name,source_url,published_on,event_start,event_end&limit=1`;
      const res = await fetch(url, { headers: { apikey: key, authorization: `Bearer ${key}` } });
      if (res.ok) row = ((await res.json()) as Row[])[0] ?? null;
    } catch {
      row = null;
    }
  }

  const here = `${SITE}/api/news-card?id=${encodeURIComponent(id)}`;
  if (!row) {
    return page(
      404,
      `<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>소식을 찾을 수 없습니다 | 비지트홀리코리아</title></head><body style="font-family:sans-serif;padding:32px;text-align:center"><p>내려갔거나 없는 소식입니다.</p><p><a href="${SITE}/">비지트홀리코리아 열어보기</a></p></body></html>`,
    );
  }

  const when = koDate(row.event_start ?? row.published_on, row.event_end);
  const sub = [when, row.source_name].filter(Boolean).join(' · ');
  const title = row.title;
  const desc = row.summary.replace(/\s+/g, ' ').trim().slice(0, 110);
  const image = `${SITE}/api/og?title=${encodeURIComponent(title)}&sub=${encodeURIComponent(sub)}`;
  const srcOk = /^https?:\/\//i.test(row.source_url);

  return page(
    200,
    `<!doctype html>
<html lang="ko"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex">
<title>${esc(title)} | 가톨릭 성지 소식</title>
<meta name="description" content="${esc(desc)}">
<meta property="og:type" content="article"><meta property="og:site_name" content="비지트홀리코리아">
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${esc(here)}"><meta property="og:image" content="${esc(image)}">
<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:image" content="${esc(image)}">
${STYLE}</head><body><main>
<div class="top"><p class="k">VISITHOLYKOREA · 가톨릭 성지 소식</p><h1>${esc(title)}</h1><p class="m">${esc(sub)}</p></div>
<div class="b"><p>${esc(row.summary)}</p>${srcOk ? `<p class="s"><a class="s" href="${esc(row.source_url)}" rel="noopener noreferrer">원문 보기 →</a></p>` : ''}</div>
<a class="go" href="${SITE}/">비지트홀리코리아 열어보기</a>
</main></body></html>`,
  );
}
