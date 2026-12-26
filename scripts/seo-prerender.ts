/**
 * `vite build` 뒤에 돈다 — dist/ 에 성지·코스별 HTML, sitemap.xml, robots.txt 를 써 넣는다.
 * 무엇을 왜 만드는지는 `lib/seo-pages.ts` 머리말.
 *
 * Vercel 은 파일이 있으면 rewrites(전부 index.html) 보다 파일을 먼저 돌려주므로
 * `/sites/<id>` 요청에 `dist/sites/<id>/index.html` 이 나간다.
 * 서비스워커 사전 캐시 목록은 vite build 때 이미 정해지므로 이 파일들은 거기 끼지 않는다.
 *
 * DB 를 못 읽으면 빌드를 깨지 않고 경고만 남긴다 — 검색 노출보다 앱 배포가 먼저다.
 */

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { BAPTISM_NAMES } from '../src/features/baptism-card/data/baptism-names.ts';
import { REGIONS } from '../src/shared/lib/regions.ts';
import { loadEnvLocal } from './lib/env.ts';
import {
  cardMeta,
  faqMeta,
  guideMeta,
  installMeta,
  homeBodyHtml,
  llmsTxt,
  loginMeta,
  organizationJsonLd,
  regionMeta,
  renderPage,
  robotsTxt,
  routeMeta,
  siteMeta,
  localSiteMeta,
  siteAlternates,
  type SeoSiteTranslation,
  sitemapXml,
  SITE_ORIGIN,
  toolPageMeta,
  ogCardUrl,
  type SeoRoute,
  type SeoSite,
} from './lib/seo-pages.ts';

const ROOT = resolve(import.meta.dirname, '..');
const DIST = join(ROOT, 'dist');

// Vercel 빌드에는 환경변수가 이미 있고 .env.local 이 없다. 로컬에서만 파일을 읽는다.
if (!process.env.VITE_SUPABASE_URL && existsSync(join(ROOT, '.env.local'))) loadEnvLocal();

const url = process.env.VITE_SUPABASE_URL;
const key = process.env.VITE_SUPABASE_ANON_KEY;

async function fetchRows<T>(query: string): Promise<T[]> {
  const res = await fetch(`${url}/rest/v1/${query}`, {
    headers: { apikey: key!, Authorization: `Bearer ${key}` },
  });
  if (!res.ok) throw new Error(`${query} → HTTP ${res.status}`);
  return (await res.json()) as T[];
}

function write(path: string, body: string) {
  const file = join(DIST, path);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, body);
}

async function main() {
  const template = readFileSync(join(DIST, 'index.html'), 'utf-8');
  // robots.txt 는 DB 와 상관없이 늘 쓴다
  write('robots.txt', robotsTxt());

  // 첫 화면에만 canonical(대표 주소)을 단다 — www·맨주소가 같은 화면을 내므로 검색엔진에 하나로 알린다 (2026-11-07).
  // 다른 모든 주소의 대비책은 spa.html(vercel.json rewrites). index.html 을 대비책으로 두면
  // /map·/quiz 같은 주소까지 "첫 화면의 복사본"으로 신고하게 된다.
  // 첫 화면·그 밖의 주소에도 공유 미리보기 그림을 단다(v7.0) — 전에는 og:image 가 아예 없어 카톡에 글자만 떴다.
  const homeImage = `  <meta property="og:image" content="${ogCardUrl('비지트홀리코리아', '길 위에서 나를 만나는 성지순례')}" />\n`;
  write('spa.html', template.replace('</head>', `${homeImage}  </head>`));
  // 첫 화면 HTML — 소개 문단·내부 링크 본문과 Organization 구조화 데이터를 넣는다. 코스 목록은 DB 를 읽은 뒤 다시 쓴다.
  const orgLd = `<script type="application/ld+json">${JSON.stringify(organizationJsonLd()).replace(/</g, '\\u003c')}</script>\n`;
  const writeHome = (routes: { slug: string; title: string }[] = []) =>
    write(
      'index.html',
      template
        .replace(
          '</head>',
          `  <link rel="canonical" href="${SITE_ORIGIN}/" />\n${homeImage}  ${orgLd}  </head>`,
        )
        .replace('<div id="root"></div>', `<div id="root">${homeBodyHtml(routes)}</div>`),
    );
  writeHome();
  // 로그인은 검색에 나올 필요가 없다 — noindex 첫 HTML
  const login = loginMeta();
  write(join(login.path, 'index.html'), renderPage(template, login));

  // 공유받은 세례명 카드 — 메신저가 주소를 읽어 카드 그림·제목을 미리보기로 띄우게 한다. DB 가 필요 없어 먼저 쓴다.
  let cards = 0;
  for (const card of BAPTISM_NAMES) {
    for (const [language, name] of Object.entries(card.names)) {
      const meta = cardMeta(language, card.slug, name);
      write(join(meta.path, 'index.html'), renderPage(template, meta));
      cards += 1;
    }
  }
  console.log(`[seo] 세례명 카드 ${cards}장 HTML`);
  // 자주 묻는 질문 — 글이 코드에 있어 DB 가 필요 없다
  const faq = faqMeta();
  write(join(faq.path, 'index.html'), renderPage(template, faq));
  // 홈 화면 추가 안내 — 카톡·문자로 보내는 링크의 미리보기(2026-12-26). DB 가 필요 없다
  const install = installMeta();
  write(join(install.path, 'index.html'), renderPage(template, install));

  if (!url || !key) {
    console.warn('[seo] Supabase 환경변수가 없어 성지별 HTML·sitemap 을 건너뜁니다.');
    return;
  }

  const sites = (
    await fetchRows<{
      id: string;
      name: string;
      seo_title: string | null;
      seo_description: string | null;
      description: string | null;
      location: string | null;
      region_province: string | null;
      lat: number | null;
      lng: number | null;
      image_url: string | null;
      phone: string | null;
      homepage_url: string | null;
    }>(
      'holy_sites?select=id,name,seo_title,seo_description,description,location,region_province,lat,lng,image_url,phone,homepage_url&order=name',
    )
  ).map<SeoSite>((r) => ({
    id: r.id,
    name: r.name,
    seoTitle: r.seo_title,
    seoDescription: r.seo_description,
    description: r.description,
    location: r.location,
    regionProvince: r.region_province,
    lat: r.lat,
    lng: r.lng,
    imageUrl: r.image_url,
    phone: r.phone,
    homepageUrl: r.homepage_url,
  }));
  const routes = await fetchRows<SeoRoute>(
    'pilgrimage_routes?select=slug,title,subtitle,description&order=sort_order',
  );

  // 외국어 번역 — 번역이 없는 성지는 그 언어 페이지·hreflang 을 만들지 않는다
  const LANGS = ['en', 'es'] as const;
  const trans = new Map<(typeof LANGS)[number], Map<string, SeoSiteTranslation>>();
  for (const lang of LANGS) {
    const rows = await fetchRows<{
      site_id: string;
      name: string;
      description: string | null;
      address_romanized: string | null;
      translation_status: string;
    }>(
      `holy_site_translations?select=site_id,name,description,address_romanized,translation_status&language=eq.${lang}&limit=2000`,
    );
    trans.set(
      lang,
      new Map(
        rows
          .filter((r) => r.name?.trim() && r.description?.trim())
          .map((r) => [
            r.site_id,
            {
              siteId: r.site_id,
              name: r.name,
              description: r.description,
              addressRomanized: r.address_romanized,
              status: r.translation_status,
            },
          ]),
      ),
    );
  }
  /** 이 성지에 번역이 있는 언어들 */
  const langsOf = (id: string) => LANGS.filter((l) => trans.get(l)!.has(id));
  const localSites = (lang: (typeof LANGS)[number]) =>
    sites.filter((s) => trans.get(lang)!.has(s.id));

  for (const meta of [
    ...sites.map((s) => siteMeta(s, langsOf(s.id))),
    ...LANGS.flatMap((lang) =>
      localSites(lang).map((s) =>
        localSiteMeta(s, trans.get(lang)!.get(s.id)!, lang, langsOf(s.id)),
      ),
    ),
    ...routes.map(routeMeta),
    guideMeta(),
    ...REGIONS.map((r) => regionMeta(r, sites)),
    // 기능 화면 4곳 — 전에는 첫 화면과 같은 제목·설명이었다(2026-12-19 점검)
    ...(['search', 'routes', 'nearby', 'compass'] as const).map((k) => toolPageMeta(k, routes)),
  ]) {
    write(join(meta.path, 'index.html'), renderPage(template, meta));
  }
  writeHome(routes);
  write('llms.txt', llmsTxt({ siteCount: sites.length, routes }));

  const paths = [
    '/',
    '/search',
    '/routes',
    '/nearby',
    '/compass',
    '/faq',
    '/guide',
    ...REGIONS.map((r) => `/region/${r}`),
    ...routes.map((r) => `/routes/${r.slug}`),
    ...sites.map((s) => `/sites/${s.id}`),
    ...LANGS.flatMap((lang) => localSites(lang).map((s) => `/${lang}/sites/${s.id}`)),
    // 세례명 카드(468개)는 sitemap 에서 뺐다(2026-12-20 사장님 승낙) — 성지 213곳이 신호의 대부분이 되게.
    // 카드 페이지 HTML 은 그대로 있어 공유 링크 미리보기는 계속 된다.
  ];
  // 모든 주소에 같은 «빌드한 날»을 단다 — 주소별 실제 수정일은 아니다
  const alternates = Object.fromEntries(
    sites.flatMap((s) => {
      const langs = langsOf(s.id);
      if (langs.length === 0) return [];
      const alts = siteAlternates(s.id, langs);
      return [`/sites/${s.id}`, ...langs.map((l) => `/${l}/sites/${s.id}`)].map((p) => [p, alts]);
    }),
  );
  write('sitemap.xml', sitemapXml(paths, new Date().toISOString().slice(0, 10), alternates));
  console.log(
    `[seo] 성지 ${sites.length}곳(영어 ${localSites('en').length}·스페인어 ${localSites('es').length}곳) · 코스 ${routes.length}개 HTML, sitemap ${paths.length}개 주소`,
  );
}

main().catch((e: unknown) => {
  console.warn('[seo] 건너뜀 —', e instanceof Error ? e.message : e);
});
