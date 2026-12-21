/**
 * `/api/quiz-card?lang=ko&r=2` — 「퀴즈 카드 공유하기」로 보낸 링크의 도착 페이지. (2026-12-21 사장님)
 *
 * 퀴즈 표지·결과의 «퀴즈 카드 공유하기» 단추가 이 주소를 보낸다. 메신저는 아래 meta 로 카드 미리보기(그림·제목)를 띄우고,
 * 받은 사람이 열면 «퀴즈 풀어보기» 단추로 비지트홀리코리아에 들어온다(소식 카드 `/api/news-card` 와 같은 방식).
 * 6개 언어(ko·en·es·fr·pt·it)를 `lang` 으로 고른다. 모르는 값은 영어. 데이터베이스는 읽지 않는다 — 글은 이 파일 안에 있다.
 * `r`(0~3)은 결과 칭호 번호 — 결과 화면에서 보낸 카드에만 붙는다.
 * 그림은 `/api/og` 가 제목·부제로 그린다.
 */

const SITE = 'https://www.visitholykorea.com';
type Lang = 'ko' | 'en' | 'es' | 'fr' | 'pt' | 'it';
const LANGS: readonly Lang[] = ['ko', 'en', 'es', 'fr', 'pt', 'it'];

interface Copy {
  title: string;
  lead: string;
  rank: [string, string, string, string];
  rankLine: string; // {rank}
  go: string;
  kicker: string;
}

const COPY: Record<Lang, Copy> = {
  ko: {
    title: '오늘의 성지순례 퀴즈',
    lead: '한국의 성지와 순교자·순례자 이야기, 얼마나 알고 계세요? 5문제로 확인해 보세요.',
    rank: ['순례를 시작하는 새내기', '길 위의 순례자', '성지의 길벗', '성지 이야기꾼'],
    rankLine: '내 결과: {rank}',
    go: '퀴즈 풀어보기',
    kicker: 'VISITHOLYKOREA · 성지순례 퀴즈',
  },
  en: {
    title: 'Today’s pilgrimage quiz',
    lead: 'How well do you know Korea’s holy sites, martyrs and pilgrims? Find out in 5 questions.',
    rank: [
      'Pilgrim just setting out',
      'Pilgrim on the road',
      'Companion of the holy sites',
      'Holy-site storyteller',
    ],
    rankLine: 'My result: {rank}',
    go: 'Take the quiz',
    kicker: 'VISITHOLYKOREA · PILGRIMAGE QUIZ',
  },
  es: {
    title: 'Quiz de peregrinación de hoy',
    lead: '¿Cuánto sabe de los santuarios, mártires y peregrinos de Corea? Compruébelo con 5 preguntas.',
    rank: [
      'Peregrino que comienza',
      'Peregrino en camino',
      'Compañero de los santuarios',
      'Narrador de santuarios',
    ],
    rankLine: 'Mi resultado: {rank}',
    go: 'Hacer el quiz',
    kicker: 'VISITHOLYKOREA · QUIZ DE PEREGRINACIÓN',
  },
  fr: {
    title: 'Quiz de pèlerinage du jour',
    lead: 'Que savez-vous des lieux saints, des martyrs et des pèlerins de Corée ? Vérifiez-le en 5 questions.',
    rank: [
      'Pèlerin qui se met en route',
      'Pèlerin en chemin',
      'Compagnon des lieux saints',
      'Conteur des lieux saints',
    ],
    rankLine: 'Mon résultat : {rank}',
    go: 'Faire le quiz',
    kicker: 'VISITHOLYKOREA · QUIZ DE PÈLERINAGE',
  },
  pt: {
    title: 'Quiz de peregrinação de hoje',
    lead: 'Quanto sabe sobre os santuários, mártires e peregrinos da Coreia? Descubra em 5 perguntas.',
    rank: [
      'Peregrino a começar',
      'Peregrino a caminho',
      'Companheiro dos santuários',
      'Contador de histórias dos santuários',
    ],
    rankLine: 'O meu resultado: {rank}',
    go: 'Fazer o quiz',
    kicker: 'VISITHOLYKOREA · QUIZ DE PEREGRINAÇÃO',
  },
  it: {
    title: 'Quiz di pellegrinaggio di oggi',
    lead: 'Quanto conosci i santuari, i martiri e i pellegrini della Corea? Scoprilo con 5 domande.',
    rank: [
      'Pellegrino agli inizi',
      'Pellegrino in cammino',
      'Compagno dei santuari',
      'Narratore dei santuari',
    ],
    rankLine: 'Il mio risultato: {rank}',
    go: 'Fai il quiz',
    kicker: 'VISITHOLYKOREA · QUIZ DI PELLEGRINAGGIO',
  },
};

const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export function GET(req: Request): Response {
  const q = new URL(req.url).searchParams;
  const asked = q.get('lang') ?? '';
  const lang: Lang = (LANGS as readonly string[]).includes(asked) ? (asked as Lang) : 'en';
  const c = COPY[lang];
  const r = Number(q.get('r'));
  const hasRank = q.has('r') && Number.isInteger(r) && r >= 0 && r <= 3;
  const rankText = hasRank ? c.rankLine.replace('{rank}', c.rank[r as 0 | 1 | 2 | 3]) : '';

  const here = `${SITE}/api/quiz-card?lang=${lang}${hasRank ? `&r=${r}` : ''}`;
  const title = c.title;
  const desc = rankText ? `${rankText} — ${c.lead}` : c.lead;
  const image = `${SITE}/api/og?title=${encodeURIComponent(title)}&sub=${encodeURIComponent(rankText || c.lead.slice(0, 38))}`;
  // 받은 사람이 눌러 들어오는 곳 — 같은 언어로 열리게 ?lang 을 붙이고, 어느 경로로 왔는지 남긴다
  const target = `${SITE}/?lang=${lang}&utm_source=quiz-card&utm_medium=share`;

  const html = `<!doctype html>
<html lang="${lang}"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex">
<title>${esc(title)} | Visit Holy Korea</title>
<meta name="description" content="${esc(desc)}">
<meta property="og:type" content="website"><meta property="og:site_name" content="Visit Holy Korea">
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${esc(here)}"><meta property="og:image" content="${esc(image)}">
<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:image" content="${esc(image)}">
<style>
body{margin:0;background:#1f2f55;font-family:'Noto Serif KR',Georgia,serif;color:#1f2f55;display:flex;min-height:100vh;align-items:center;justify-content:center;padding:16px;box-sizing:border-box}
main{max-width:440px;width:100%;background:#f4f3ef;border:1px solid #d9d6cc;border-radius:16px;padding:28px 24px;text-align:center}
.k{font-size:12px;font-weight:700;letter-spacing:.04em;color:#8b2e2e;margin:0}
h1{font-size:26px;line-height:1.3;margin:12px 0 8px}
.r{font-size:17px;font-weight:700;color:#c0703a;margin:0 0 10px}
p.l{font-size:16px;line-height:1.7;margin:0 0 22px}
.go{display:block;padding:16px;border-radius:12px;background:#1f2f55;color:#f4f3ef;font-weight:700;font-size:17px;text-decoration:none}
</style></head><body><main>
<p class="k">${esc(c.kicker)}</p><h1>${esc(title)}</h1>
${rankText ? `<p class="r">${esc(rankText)}</p>` : ''}
<p class="l">${esc(c.lead)}</p>
<a class="go" href="${esc(target)}">${esc(c.go)}</a>
</main></body></html>`;

  return new Response(html, {
    status: 200,
    headers: {
      'content-type': 'text/html; charset=utf-8',
      'cache-control': 'public, max-age=3600, s-maxage=86400',
    },
  });
}
