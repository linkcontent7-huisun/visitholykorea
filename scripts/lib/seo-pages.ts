/**
 * 검색엔진·AI 검색기·인스타/카톡 미리보기용 "주소별 첫 HTML" 을 만든다.
 *
 * 앱은 index.html 한 장을 모든 주소에 돌려주는 SPA 라, 자바스크립트를 실행하지 않는
 * 검색기·AI 크롤러·링크 미리보기는 213곳 어디로 와도 앱 소개 한 장만 봤다(2026-10-31 실측).
 * 그래서 빌드 뒤에 성지·코스마다 제목·설명·구조화 데이터를 넣은 HTML 을 따로 써 둔다.
 * 네트워크·파일을 만지지 않는 순수 함수만 둔다 — 테스트하기 쉽게.
 */

import { FAQ } from '../../src/pages/content/faq.ts';
import { cardLanguage } from '../../src/features/baptism-card/lib/card-image.ts';
import { GUIDE } from '../../src/pages/content/guide.ts';
import { DICTIONARY, fillPlaceholders } from '../../src/shared/i18n/dictionary.ts';
import { haversineKm } from '../../src/shared/lib/geo.ts';
import { REGIONS, REGION_COORDS, type Region } from '../../src/shared/lib/regions.ts';

export const SITE_ORIGIN = 'https://visitholykorea.com';

/**
 * 공유 미리보기 그림 주소 — `api/og.ts` 가 제목·부제를 넣어 1200×630 으로 그린다(v7.0).
 * 사진이 없는 성지·코스·첫 화면이 로고 대신 이것을 쓴다.
 */
export function ogCardUrl(title: string, sub?: string | null): string {
  const q = new URLSearchParams({ title });
  if (sub) q.set('sub', sub);
  return `${SITE_ORIGIN}/api/og?${q.toString()}`;
}

/** `/images/…` 처럼 도메인 없는 주소에 우리 도메인을 붙인다. 이미 전체 주소면 그대로 */
export function absoluteUrl(url: string): string {
  return url.startsWith('/') ? `${SITE_ORIGIN}${url}` : url;
}

export interface SeoSite {
  id: string;
  name: string;
  seoTitle: string | null;
  seoDescription: string | null;
  description: string | null;
  location: string | null;
  regionProvince: string | null;
  lat: number | null;
  lng: number | null;
  imageUrl: string | null;
  /** 아래 2칸은 없을 수 있다(전화 166곳·누리집 77곳, 2026-12-24 조회). 옛 시험 자료는 생략 가능.
   *  미사 시간은 일부러 넣지 않는다 — 확인된 곳이 57곳 중 1곳뿐이라 틀린 시간이 AI 답에 퍼질 수 있다(사장님 2026-12-26) */
  phone?: string | null;
  homepageUrl?: string | null;
}

export interface SeoRoute {
  slug: string;
  title: string;
  subtitle: string | null;
  description: string | null;
}

export interface PageMeta {
  path: string;
  title: string;
  description: string;
  image: string;
  /** schema.org 구조화 데이터 — 검색기가 "이건 성지, 주소는 여기" 라고 알아듣게 */
  jsonLd: Record<string, unknown>;
  /** 자바스크립트를 안 돌리는 크롤러가 읽을 본문. 앱이 뜨면 React 가 이 자리를 덮어쓴다 */
  bodyHtml: string;
  /** `<html lang>` — 없으면 index.html 의 ko 그대로. 영어 카드가 ko 로 신고되지 않게 */
  lang?: string;
  /** true 면 검색 결과에서 빼 달라는 표시(robots noindex)를 달고 canonical 은 달지 않는다 — 로그인 같은 곳 */
  noindex?: boolean;
  /** 같은 내용의 다른 언어 주소 — `<link rel="alternate" hreflang>` 로 달린다(자기 자신도 넣는다) */
  alternates?: { hreflang: string; path: string }[];
}

/** DB `holy_site_translations` 한 줄 — 영어 정적 페이지용 */
export interface SeoSiteTranslation {
  siteId: string;
  name: string;
  description: string | null;
  addressRomanized: string | null;
  /** 'machine' 은 기계 번역(화면에 그렇게 밝힌다), 'reviewed' 는 사람이 본 것 */
  status: string;
}

/** 영어 페이지 주소 짝 — 한국어 쪽과 영어 쪽이 서로를 가리킨다 */
export function siteAlternates(
  id: string,
  langs: readonly string[] = ['en'],
): NonNullable<PageMeta['alternates']> {
  return [
    { hreflang: 'ko', path: `/sites/${id}` },
    ...langs.map((l) => ({ hreflang: l, path: `/${l}/sites/${id}` })),
    { hreflang: 'x-default', path: `/sites/${id}` },
  ];
}

export function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/** 검색 결과에 잘리지 않는 길이(약 160자)로 줄인다 */
function clip(s: string, max = 160): string {
  const one = s.replace(/\s+/g, ' ').trim();
  return one.length > max ? `${one.slice(0, max - 1)}…` : one;
}

/** http(s) 주소만 통과시킨다(javascript: 같은 것이 링크·구조화 데이터에 들어가지 않게). 아니면 null */
function safeHttpUrl(url: string | null | undefined): string | null {
  const u = url?.trim();
  return u && /^https?:\/\//i.test(u) ? u : null;
}

export function siteMeta(site: SeoSite, langs: readonly string[] = []): PageMeta {
  const path = `/sites/${site.id}`;
  // '성지순례' 검색어를 노린 꼬리(2026-11-16 사장님 결정, B안). src/app/routes/document-title.ts 와 같아야 한다
  const title = `${site.seoTitle?.trim() || site.name} | 천주교 성지순례 · 비지트홀리코리아`;
  const description = clip(
    site.seoDescription?.trim() || site.description?.trim() || `${site.name} — 한국 천주교 성지`,
  );
  // 자체 저장 사진은 DB 에 `/images/sites/….jpg` 처럼 도메인 없이 적혀 있다 — 메신저 미리보기는 전체 주소가
  // 있어야 그림을 읽으므로 붙인다(점검 B 고장 1, 18곳, 2026-11-22)
  const image = site.imageUrl
    ? absoluteUrl(site.imageUrl)
    : ogCardUrl(site.name, site.regionProvince || site.location);
  const jsonLd: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': ['TouristAttraction', 'PlaceOfWorship'],
    name: site.name,
    description,
    url: `${SITE_ORIGIN}${path}`,
    image,
    ...(site.location && {
      address: {
        '@type': 'PostalAddress',
        streetAddress: site.location,
        ...(site.regionProvince && { addressRegion: site.regionProvince }),
        addressCountry: 'KR',
      },
    }),
    ...(site.lat != null &&
      site.lng != null && {
        geo: { '@type': 'GeoCoordinates', latitude: site.lat, longitude: site.lng },
      }),
    ...(site.phone?.trim() && { telephone: site.phone.trim() }),
    ...(safeHttpUrl(site.homepageUrl) && { sameAs: [safeHttpUrl(site.homepageUrl)] }),
  };
  const bodyHtml = [
    `<h1>${escapeHtml(site.name)}</h1>`,
    site.location ? `<p>${escapeHtml(site.location)}</p>` : '',
    site.description ? `<p>${escapeHtml(site.description.trim())}</p>` : '',
    site.phone?.trim() ? `<p>전화: ${escapeHtml(site.phone.trim())}</p>` : '',
    safeHttpUrl(site.homepageUrl)
      ? `<p><a href="${escapeHtml(safeHttpUrl(site.homepageUrl)!)}" rel="noopener">공식 누리집</a></p>`
      : '',
  ].join('');
  return {
    path,
    title,
    description,
    image,
    jsonLd,
    bodyHtml,
    ...(langs.length > 0 && { alternates: siteAlternates(site.id, langs) }),
  };
}

/**
 * 성지 영어 정적 페이지(`/en/sites/<id>`). DB 영어 번역을 쓴다.
 * 기계 번역이면 본문에 «기계 번역» 사실을 밝히고, 한국어 원문 링크를 단다. 미사 시간 등 바뀌는 정보는 넣지 않는다.
 */
/** 영어·스페인어 정적 페이지 문구 — 기계 번역이면 그렇게 밝힌다 */
const LOCAL_TEXT = {
  en: {
    tail: 'Korean Catholic Pilgrimage Site · Visit Holy Korea',
    fallback: (n: string) => `${n} — a Catholic pilgrimage site in Korea`,
    machine:
      'Machine-translated from Korean; it may contain errors. Please check with the site or your diocese before you travel.',
    original: 'Korean original (한국어)',
  },
  es: {
    tail: 'Santuario católico de peregrinación en Corea · Visit Holy Korea',
    fallback: (n: string) => `${n} — santuario católico de peregrinación en Corea`,
    machine:
      'Traducido automáticamente del coreano; puede contener errores. Consulte con el santuario o con su diócesis antes de viajar.',
    original: 'Original en coreano (한국어)',
  },
} as const;
export type LocalLang = keyof typeof LOCAL_TEXT;

/**
 * 성지 외국어 정적 페이지(`/<lang>/sites/<id>`). DB 번역을 쓴다.
 * 기계 번역이면 본문에 «기계 번역» 사실을 밝히고, 한국어 원문 링크를 단다. 미사 시간 등 바뀌는 정보는 넣지 않는다.
 * `langs` 는 이 성지에 번역이 있는 모든 언어 — hreflang 짝을 한국어·다른 언어 쪽과 같게 맞춘다.
 */
export function localSiteMeta(
  site: SeoSite,
  tr: SeoSiteTranslation,
  lang: LocalLang,
  langs: readonly string[] = [lang],
): PageMeta {
  const L = LOCAL_TEXT[lang];
  const path = `/${lang}/sites/${site.id}`;
  const name = tr.name.trim() || site.name;
  const title = `${name} | ${L.tail}`;
  const text = tr.description?.trim() || '';
  const description = clip(text || L.fallback(name));
  const image = site.imageUrl
    ? absoluteUrl(site.imageUrl)
    : ogCardUrl(name, tr.addressRomanized || site.regionProvince);
  const jsonLd: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': ['TouristAttraction', 'PlaceOfWorship'],
    name,
    alternateName: site.name,
    description,
    url: `${SITE_ORIGIN}${path}`,
    inLanguage: lang,
    image,
    ...((tr.addressRomanized || site.location) && {
      address: {
        '@type': 'PostalAddress',
        streetAddress: tr.addressRomanized || site.location,
        addressCountry: 'KR',
      },
    }),
    ...(site.lat != null &&
      site.lng != null && {
        geo: { '@type': 'GeoCoordinates', latitude: site.lat, longitude: site.lng },
      }),
  };
  const machine = tr.status !== 'reviewed';
  const bodyHtml = [
    `<h1>${escapeHtml(name)}</h1>`,
    tr.addressRomanized ? `<p>${escapeHtml(tr.addressRomanized)}</p>` : '',
    text ? `<p>${escapeHtml(text)}</p>` : '',
    machine ? `<p><em>${L.machine}</em></p>` : '',
    `<p><a href="/sites/${escapeHtml(site.id)}">${L.original}</a> · <a href="/">Visit Holy Korea</a></p>`,
  ].join('');
  return {
    path,
    title,
    description,
    image,
    jsonLd,
    bodyHtml,
    lang,
    alternates: siteAlternates(site.id, langs),
  };
}

/** 영어 페이지(옛 이름 유지) */
export function enSiteMeta(
  site: SeoSite,
  tr: SeoSiteTranslation,
  langs: readonly string[] = ['en'],
): PageMeta {
  return localSiteMeta(site, tr, 'en', langs);
}

/** 「성지순례, 처음이라면」 안내 글 — '성지순례' 검색어를 노린다(2026-11-16) */
export function guideMeta(): PageMeta {
  const path = '/guide';
  const title =
    '성지순례 처음 가는 법 - 어디로·미사 시간·순례 예절 | 천주교 성지순례 · 비지트홀리코리아';
  const description =
    '처음 가는 한국 천주교 성지순례 안내. 가까운 성지 찾기, 하루 순례 코스, 미사 시간 확인, 성지에서 지킬 예절까지.';
  return {
    path,
    title,
    description,
    image: ogCardUrl('성지순례, 처음이라면', '비지트홀리코리아'),
    jsonLd: {
      '@context': 'https://schema.org',
      '@type': 'Article',
      headline: '성지순례, 처음이라면',
      inLanguage: 'ko',
      url: `${SITE_ORIGIN}${path}`,
    },
    bodyHtml: guideBodyHtml(),
  };
}

/** 자바스크립트를 안 돌리는 검색기도 안내 글 전체를 읽게 한국어 본문을 그대로 넣는다 */
function guideBodyHtml(): string {
  const g = GUIDE.ko;
  return [
    `<h1>${escapeHtml(g.title)}</h1>`,
    `<p>${escapeHtml(g.lead)}</p>`,
    ...g.sections.map(
      (s) =>
        `<h2>${escapeHtml(s.heading)}</h2>` +
        (s.body ? `<p>${escapeHtml(s.body)}</p>` : '') +
        (s.items
          ? `<ul>${s.items.map((i) => `<li>${escapeHtml(i.text)}</li>`).join('')}</ul>`
          : ''),
    ),
  ].join('');
}

export function routeMeta(route: SeoRoute): PageMeta {
  const path = `/routes/${route.slug}`;
  const title = `${route.title} | Visit Holy Korea 순례 코스`;
  const description = clip(route.description || route.subtitle || route.title);
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'TouristTrip',
    name: route.title,
    description,
    url: `${SITE_ORIGIN}${path}`,
  };
  const bodyHtml = [
    `<h1>${escapeHtml(route.title)}</h1>`,
    route.subtitle ? `<p>${escapeHtml(route.subtitle)}</p>` : '',
    route.description ? `<p>${escapeHtml(route.description)}</p>` : '',
  ].join('');
  return {
    path,
    title,
    description,
    image: ogCardUrl(route.title, route.subtitle),
    jsonLd,
    bodyHtml,
  };
}

/** 메신저 미리보기에 뜨는 카드 제목·설명 — 앱의 `baptismCardShareText` 와 같은 말 */
const CARD_TEXT: Record<string, { title: string; description: string }> = {
  ko: {
    title: '「{name}」 세례명 카드',
    description:
      '「{name}」 세례명으로 만나는 한국 성지예요. 눌러서 카드를 보고, 내 세례명 카드도 만들어 보세요.',
  },
  en: {
    title: 'Baptismal name card: {name}',
    description:
      'Korean holy sites for the baptismal name {name}. Open the card and make one for your own name.',
  },
  es: {
    title: 'Tarjeta del nombre de bautismo: {name}',
    description:
      'Santuarios de Corea para el nombre de bautismo {name}. Abre la tarjeta y crea la de tu nombre.',
  },
  fr: {
    title: 'Carte du nom de baptême : {name}',
    description:
      'Les sanctuaires de Corée pour le nom de baptême {name}. Ouvrez la carte et créez celle de votre nom.',
  },
  pt: {
    title: 'Cartão do nome de batismo: {name}',
    description:
      'Santuários da Coreia para o nome de batismo {name}. Abra o cartão e crie o do seu nome.',
  },
  it: {
    title: 'Carta del nome di battesimo: {name}',
    description:
      'I santuari della Corea per il nome di battesimo {name}. Apri la carta e crea quella del tuo nome.',
  },
};

/**
 * 공유받은 세례명 카드(`/card/<언어>/<영어 세례명>`)의 미리보기.
 * 그림은 `public/baptism-cards/og/` 의 JPG — 카카오톡 등 미리보기 수집기가 webp 를 못 읽는 경우가 있어
 * 따로 만들어 둔다(scripts/make-card-og.sh).
 */
export function cardMeta(language: string, slug: string, name: string): PageMeta {
  const path = `/card/${language}/${slug}`;
  const text = CARD_TEXT[language] ?? CARD_TEXT.en!;
  const title = `${text.title.replace('{name}', name)} | Visit Holy Korea`;
  const description = text.description.replace('{name}', name);
  const image = `${SITE_ORIGIN}/baptism-cards/og/${cardLanguage(language, slug)}/${slug}.jpg`;
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    name: title,
    description,
    url: `${SITE_ORIGIN}${path}`,
    image,
  };
  // 본문은 카드 화면(BaptismCardPage)에 실제로 있는 글 — 그림 설명(h1)과 사이트로 가는 버튼
  const lang = language in DICTIONARY.baptismCardAlt ? (language as 'ko') : 'en';
  const alt = fillPlaceholders(DICTIONARY.baptismCardAlt[lang], { name });
  const bodyHtml = [
    `<h1>${escapeHtml(alt)}</h1>`,
    `<p>${escapeHtml(description)}</p>`,
    `<p><a href="/">${escapeHtml(DICTIONARY.baptismCardVisit[lang])}</a></p>`,
  ].join('');
  return { path, title, description, image, jsonLd, bodyHtml, lang: language };
}

/** 시·도 화면(RegionLandingPage)과 같은 반경 — 바꾸면 둘을 같이 바꾼다 */
export const REGION_RADIUS_KM = 45;

/**
 * `/region/<시·도>` — 화면과 같은 계산(시·도 중심에서 45km 안, 가까운 순)으로 성지 목록을 넣는다.
 * 글은 화면의 한국어 문구(regionHero* 등)를 그대로 쓴다. 새 문장을 짓지 않는다.
 */
export function regionMeta(region: Region, sites: readonly SeoSite[]): PageMeta {
  const path = `/region/${region}`;
  const ko = (key: keyof typeof DICTIONARY) =>
    fillPlaceholders((DICTIONARY[key] as { ko: string }).ko, {
      region,
      radius: REGION_RADIUS_KM,
    });
  const heading = `${ko('regionHeroTitle')} ${ko('regionHeroTitleLine2')}`;
  // 탭 제목 규칙(document-title.ts titleFromHeading)과 같은 모양: 「화면 제목 | Visit Holy Korea」
  const title = `${heading} | Visit Holy Korea`;
  const description = ko('regionHeroSubtitle');
  const center = REGION_COORDS[region];
  const nearby = sites
    .filter((s) => s.lat != null && s.lng != null)
    .map((s) => ({ site: s, km: haversineKm(center.lat, center.lng, s.lat!, s.lng!) }))
    .filter((x) => x.km <= REGION_RADIUS_KM)
    .sort((a, b) => a.km - b.km);
  const countLine = `${fillPlaceholders(DICTIONARY.siteCountUnit.ko, { count: nearby.length })} · ${fillPlaceholders(
    DICTIONARY.regionSiteCountLabel.ko,
    { region, radius: REGION_RADIUS_KM, total: sites.length },
  )}`;
  const bodyHtml = [
    `<h1>${escapeHtml(heading)}</h1>`,
    `<p>${escapeHtml(description)}</p>`,
    `<p>${escapeHtml(countLine)}</p>`,
    nearby.length
      ? `<ul>${nearby
          .map(
            ({ site }) =>
              `<li><a href="/sites/${encodeURIComponent(site.id)}">${escapeHtml(site.name)}</a>${
                site.location ? ` — ${escapeHtml(site.location)}` : ''
              }</li>`,
          )
          .join('')}</ul>`
      : '',
  ].join('');
  return {
    path,
    title,
    description,
    image: ogCardUrl(heading, '비지트홀리코리아'),
    jsonLd: {
      '@context': 'https://schema.org',
      '@type': 'CollectionPage',
      name: heading,
      description,
      inLanguage: 'ko',
      url: `${SITE_ORIGIN}${path}`,
    },
    bodyHtml,
  };
}

/** `/faq` — 화면(FaqPage)의 한국어 문답을 그대로 넣는다. 탭에 숨은 둘째 묶음도 함께 */
export function faqMeta(): PageMeta {
  const path = '/faq';
  const heading = DICTIONARY.faqPageTitle.ko;
  const description = DICTIONARY.faqPageSub.ko;
  const f = FAQ.ko;
  const bodyHtml = [
    `<h1>${escapeHtml(heading)}</h1>`,
    `<p>${escapeHtml(description)}</p>`,
    ...f.tabs.map(
      (tab, i) =>
        `<h2>${escapeHtml(tab)}</h2>` +
        f.items[i]!.map((it) => `<h3>${escapeHtml(it.q)}</h3><p>${escapeHtml(it.a)}</p>`).join(''),
    ),
  ].join('');
  return {
    path,
    title: `${heading} | Visit Holy Korea`,
    description,
    image: ogCardUrl(heading, '비지트홀리코리아'),
    jsonLd: {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      inLanguage: 'ko',
      url: `${SITE_ORIGIN}${path}`,
      mainEntity: f.items.flat().map((it) => ({
        '@type': 'Question',
        name: it.q,
        acceptedAnswer: { '@type': 'Answer', text: it.a },
      })),
    },
    bodyHtml,
  };
}

/**
 * index.html 의 제목·설명·OG 태그를 갈아 끼우고 canonical·구조화 데이터·본문을 넣는다.
 * 원본 태그를 정규식으로 찾으므로, index.html 의 해당 태그 모양이 바뀌면 테스트가 먼저 깨진다.
 */
export function renderPage(template: string, meta: PageMeta): string {
  const t = escapeHtml(meta.title);
  const d = escapeHtml(meta.description);
  const url = `${SITE_ORIGIN}${meta.path}`;
  // JSON 안의 "</script>" 가 태그를 닫지 않게 < 를 유니코드 이스케이프한다
  const ld = JSON.stringify(meta.jsonLd).replace(/</g, '\\u003c');
  const extraHead = [
    ...(meta.noindex
      ? [`<meta name="robots" content="noindex" />`]
      : [`<link rel="canonical" href="${url}" />`]),
    ...(meta.alternates ?? []).map(
      (a) =>
        `<link rel="alternate" hreflang="${escapeHtml(a.hreflang)}" href="${escapeHtml(`${SITE_ORIGIN}${a.path}`)}" />`,
    ),
    `<meta property="og:url" content="${url}" />`,
    `<meta property="og:image" content="${escapeHtml(meta.image)}" />`,
    `<script type="application/ld+json">${ld}</script>`,
  ].join('\n    ');

  const out = template
    .replace(/<html lang="[^"]*">/, `<html lang="${escapeHtml(meta.lang ?? 'ko')}">`)
    .replace(/<title>[^<]*<\/title>/, `<title>${t}</title>`)
    .replace(/(<meta\s+name="description"\s+content=")[^"]*(")/, `$1${d}$2`)
    .replace(/(<meta property="og:title" content=")[^"]*(")/, `$1${t}$2`)
    .replace(/(<meta\s+property="og:description"\s+content=")[^"]*(")/, `$1${d}$2`)
    .replace('</head>', `    ${extraHead}\n  </head>`)
    .replace('<div id="root"></div>', `<div id="root">${meta.bodyHtml}</div>`);
  return out;
}

/**
 * sitemap.xml. `lastmod`(YYYY-MM-DD)를 주면 모든 주소에 같은 날짜를 단다 — 빌드 때마다 DB 에서 새로 만든
 * 페이지이므로 «이 날짜 기준 최신»이라는 뜻이다. 주소별 실제 수정일은 아니다.
 */
export function sitemapXml(
  paths: string[],
  lastmod?: string,
  alternates: Record<string, PageMeta['alternates']> = {},
): string {
  const mod = lastmod ? `<lastmod>${escapeHtml(lastmod)}</lastmod>` : '';
  const urls = paths
    .map((p) => {
      const alts = (alternates[p] ?? [])
        .map(
          (a) =>
            `<xhtml:link rel="alternate" hreflang="${escapeHtml(a.hreflang)}" href="${escapeHtml(`${SITE_ORIGIN}${encodeURI(a.path)}`)}"/>`,
        )
        .join('');
      return `  <url><loc>${escapeHtml(`${SITE_ORIGIN}${encodeURI(p)}`)}</loc>${mod}${alts}</url>`;
    })
    .join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls}\n</urlset>\n`;
}

export function robotsTxt(): string {
  return `User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /account\n\nSitemap: ${SITE_ORIGIN}/sitemap.xml\n`;
}

/** 사이트(단체) 구조화 데이터 — 검색기가 «비지트홀리코리아»가 하나의 서비스임을 알게 한다. sameAs(공식 SNS)는 확인된 주소가 생기면 넣는다 */
export function organizationJsonLd(): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: '비지트홀리코리아',
    alternateName: ['Visit Holy Korea', '비지트 홀리 코리아'],
    url: `${SITE_ORIGIN}/`,
    logo: `${SITE_ORIGIN}/logo.png`,
  };
}

/**
 * 첫 화면의 크롤러용 본문 — 자바스크립트를 안 돌리는 검색기가 «무엇을 하는 곳이고 어디로 이어지는지» 읽게 한다.
 * 앱이 뜨면 React 가 이 자리를 덮어쓰므로 화면 모양은 바뀌지 않는다. 코스 목록은 DB 를 읽은 뒤에만 들어간다.
 */
export function homeBodyHtml(routes: readonly Pick<SeoRoute, 'slug' | 'title'>[] = []): string {
  const regionLinks = REGIONS.map(
    (r) => `<li><a href="/region/${encodeURIComponent(r)}">${escapeHtml(r)} 성지순례</a></li>`,
  ).join('');
  const routeLinks = routes
    .map(
      (r) => `<li><a href="/routes/${encodeURIComponent(r.slug)}">${escapeHtml(r.title)}</a></li>`,
    )
    .join('');
  return [
    '<h1>비지트홀리코리아 — 한국 천주교 성지순례</h1>',
    '<p>한국 천주교 성지 200여 곳의 위치와 이야기를 지도에서 찾고, 가까운 성지와 순례 코스를 고를 수 있는 성지순례 안내입니다.</p>',
    '<ul>',
    '<li><a href="/search">성지 찾기</a></li>',
    '<li><a href="/nearby">내 주변 성지</a></li>',
    '<li><a href="/routes">성지순례 코스</a></li>',
    '<li><a href="/compass">오늘의 성지 일정</a></li>',
    '<li><a href="/guide">성지순례 처음 가는 법</a></li>',
    '<li><a href="/faq">자주 묻는 질문</a></li>',
    '</ul>',
    '<h2>지역별 성지</h2>',
    `<ul>${regionLinks}</ul>`,
    routeLinks ? `<h2>순례 코스</h2><ul>${routeLinks}</ul>` : '',
  ].join('');
}

/** 화면은 있지만 성지처럼 DB 글이 없는 «기능 화면» 4곳의 제목·설명·본문. 글은 화면의 한국어 문구를 그대로 쓴다 */
export function toolPageMeta(
  kind: 'search' | 'routes' | 'nearby' | 'compass',
  routes: readonly Pick<SeoRoute, 'slug' | 'title'>[] = [],
): PageMeta {
  const heading = {
    search: DICTIONARY.searchPageTitle.ko,
    routes: '성지순례 코스',
    nearby: '내 주변 성지·성당·공소',
    compass: DICTIONARY.compassTitle.ko,
  }[kind];
  const description = {
    search: '지역이나 이름으로 한국 천주교 성지를 찾아 지도와 목록으로 볼 수 있어요.',
    routes: '여러 성지를 이어서 걷는 천주교 성지순례 코스를 모았어요.',
    nearby: DICTIONARY.nearbyEntrySub.ko,
    compass: DICTIONARY.compassSub.ko,
  }[kind];
  const path = `/${kind}`;
  const links =
    kind === 'routes' && routes.length
      ? `<ul>${routes
          .map(
            (r) =>
              `<li><a href="/routes/${encodeURIComponent(r.slug)}">${escapeHtml(r.title)}</a></li>`,
          )
          .join('')}</ul>`
      : kind === 'search'
        ? `<ul>${REGIONS.map((r) => `<li><a href="/region/${encodeURIComponent(r)}">${escapeHtml(r)}</a></li>`).join('')}</ul>`
        : '';
  return {
    path,
    title: `${heading} | ${kind === 'routes' ? '천주교 성지순례 · 비지트홀리코리아' : 'Visit Holy Korea'}`,
    description,
    image: ogCardUrl(heading, '비지트홀리코리아'),
    jsonLd: {
      '@context': 'https://schema.org',
      '@type': 'WebPage',
      name: heading,
      description,
      inLanguage: 'ko',
      url: `${SITE_ORIGIN}${path}`,
    },
    bodyHtml: `<h1>${escapeHtml(heading)}</h1><p>${escapeHtml(description)}</p>${links}`,
  };
}

/** `/login` — 검색에 나올 필요가 없는 화면. noindex 를 단 첫 HTML 을 따로 둔다(앱이 뜨면 화면은 그대로) */
/**
 * `/install` — 홈 화면에 추가하는 방법(2026-12-26). 카톡·문자로 보내는 링크라 미리보기 제목·그림이 중요하다.
 * 검색 결과에는 필요 없어 noindex(로그인과 같음). 본문은 자바스크립트가 안 도는 미리보기 로봇용 요약.
 */
export function installMeta(): PageMeta {
  const heading = DICTIONARY.installApp.ko;
  const description = `비지트홀리코리아를 휴대폰 홈 화면에 추가하는 방법 — ${DICTIONARY.installPageSub.ko}`;
  return {
    path: '/install',
    // 카톡 미리보기 첫 줄 — 받는 사람이 무엇을 하는 링크인지 바로 알게
    title: DICTIONARY.installShareText.ko,
    description,
    image: ogCardUrl(heading, '비지트홀리코리아 · 앱처럼 바로 열기'),
    jsonLd: {
      '@context': 'https://schema.org',
      '@type': 'WebPage',
      name: heading,
      description,
      inLanguage: 'ko',
    },
    bodyHtml: `<h1>${escapeHtml(heading)}</h1><p>${escapeHtml(description)}</p>`,
    noindex: true,
  };
}

export function loginMeta(): PageMeta {
  return {
    path: '/login',
    title: '로그인 | Visit Holy Korea',
    description: '비지트홀리코리아 로그인',
    image: ogCardUrl('비지트홀리코리아', '로그인'),
    jsonLd: {
      '@context': 'https://schema.org',
      '@type': 'WebPage',
      name: '로그인',
      inLanguage: 'ko',
    },
    bodyHtml: '',
    noindex: true,
  };
}

/** `/llms.txt` — AI 검색기가 읽는 글 파일. 화면 문구와 DB 에서 확인된 사실만 쓴다(미사 시간 등 바뀌는 값은 넣지 않는다) */
export function llmsTxt(info: {
  siteCount: number;
  routes: readonly Pick<SeoRoute, 'slug' | 'title'>[];
}): string {
  const page = (path: string, name: string, note: string) =>
    `- [${name}](${SITE_ORIGIN}${path}): ${note}`;
  return [
    '# 비지트홀리코리아 (Visit Holy Korea)',
    '',
    `> 한국 천주교 성지 ${info.siteCount}곳의 위치·이야기·순례 코스를 한곳에서 찾는 성지순례 안내 서비스. 대표 주소 ${SITE_ORIGIN}/`,
    '',
    '## English summary',
    `Visit Holy Korea is an independent guide to ${info.siteCount} Korean Catholic shrines, martyrs' sites and pilgrimage routes: map, nearby sites, courses and background stories.`,
    "It is an unofficial companion for pilgrims visiting Korea, including those coming for World Youth Day 2027 in Seoul, and is not affiliated with the event's organisers.",
    '- The app is available in English, Spanish, French, Portuguese, Italian and Korean (choose a language in the app). Pages that crawlers read are currently Korean only.',
    '- Mass times and contact details can change. Confirm with the parish or shrine before you go.',
    '',
    '## 주요 페이지',
    page('/search', '성지 찾기', '지역·이름으로 성지 검색'),
    page('/nearby', '내 주변 성지', '현재 위치에서 가까운 성지·성당·공소'),
    page('/routes', '성지순례 코스', '성지를 이어 걷는 순례 코스'),
    page('/guide', '성지순례 처음 가는 법', '준비·미사 시간 확인·예절 안내'),
    page('/faq', '자주 묻는 질문', '이용 방법 문답'),
    '',
    '## 지역별 성지',
    ...REGIONS.map((r) =>
      page(`/region/${encodeURIComponent(r)}`, `${r} 성지순례`, `${r} 지역 성지 목록`),
    ),
    '',
    ...(info.routes.length
      ? [
          '## 순례 코스',
          ...info.routes.map((r) =>
            page(`/routes/${encodeURIComponent(r.slug)}`, r.title, '순례 코스'),
          ),
          '',
        ]
      : []),
    '## 이용 안내',
    '- 각 성지 상세 주소는 `/sites/<id>` 입니다. 전체 목록은 sitemap.xml 을 보세요: ' +
      `${SITE_ORIGIN}/sitemap.xml`,
    '- 미사 시간·연락처는 바뀔 수 있으니 방문 전에 각 성지의 공식 안내를 확인하세요.',
    '',
  ].join('\n');
}
