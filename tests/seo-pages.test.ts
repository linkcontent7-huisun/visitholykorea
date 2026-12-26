import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  cardMeta,
  faqMeta,
  homeBodyHtml,
  llmsTxt,
  loginMeta,
  organizationJsonLd,
  regionMeta,
  renderPage,
  robotsTxt,
  routeMeta,
  siteMeta,
  enSiteMeta,
  localSiteMeta,
  siteAlternates,
  sitemapXml,
  toolPageMeta,
  type SeoSite,
} from '../scripts/lib/seo-pages';

const template = readFileSync('index.html', 'utf-8');

const site: SeoSite = {
  id: '05cc24b2-c528-41c4-8c9d-467ac597c3df',
  name: '서짓골 성지',
  seoTitle: '서짓골 성지 - 15년을 떠돈 순교자의 유해',
  seoDescription: '충남 보령 서짓골성지, 다블뤼 주교 등 순교자들의 유해가 머물렀던 곳.',
  description: '본문 <설명>',
  location: '충청남도 보령시 미산면 평라리 438-3',
  regionProvince: '충남',
  lat: 36.23,
  lng: 126.65,
  imageUrl: null,
};

describe('renderPage — 실제 index.html 로', () => {
  const html = renderPage(template, siteMeta(site));

  it('제목·설명·OG 가 성지 것으로 바뀐다 (원래 앱 소개 문구가 남지 않는다)', () => {
    expect(html).toContain(
      '<title>서짓골 성지 - 15년을 떠돈 순교자의 유해 | 천주교 성지순례 · 비지트홀리코리아</title>',
    );
    expect(html).toMatch(/name="description"\s+content="충남 보령 서짓골성지/);
    expect(html).toMatch(/og:title" content="서짓골 성지 - 15년/);
    expect(html).toMatch(/og:description"\s+content="충남 보령/);
    expect(html).not.toContain('<title>Visit Holy Korea - 길 위에서');
  });

  it('canonical·구조화 데이터·크롤러용 본문이 들어간다', () => {
    expect(html).toContain(
      `<link rel="canonical" href="https://visitholykorea.com/sites/${site.id}" />`,
    );
    expect(html).toContain('"@type":["TouristAttraction","PlaceOfWorship"]');
    expect(html).toContain('"latitude":36.23');
    expect(html).toContain('<div id="root"><h1>서짓골 성지</h1>');
    expect(html).toContain('본문 &lt;설명&gt;'); // HTML 이스케이프
  });

  it('JSON 안의 </script> 가 태그를 닫지 못한다', () => {
    const evil = renderPage(template, siteMeta({ ...site, name: '</script><b>' }));
    // index.html 에도 사이트 이름 블록(WebSite)이 있어 페이지 것은 맨 끝에 붙는다(2026-11-07)
    const ld = evil.split('application/ld+json">').at(-1)!.split('</script>')[0]!;
    expect(ld).toContain('\\u003c/script>');
  });
});

describe('seo 보조', () => {
  it('seo_title 이 없으면 성지 이름을 쓴다', () => {
    expect(siteMeta({ ...site, seoTitle: null }).title).toBe(
      '서짓골 성지 | 천주교 성지순례 · 비지트홀리코리아',
    );
  });

  it('코스 메타', () => {
    const m = routeMeta({ slug: 'naepo-walk', title: '내포 길', subtitle: null, description: 'd' });
    expect(m.path).toBe('/routes/naepo-walk');
    expect(m.jsonLd['@type']).toBe('TouristTrip');
  });

  it('sitemap 은 한글 주소를 인코딩한다, robots 는 sitemap 을 가리킨다', () => {
    expect(sitemapXml(['/region/서울'])).toContain('/region/%EC%84%9C%EC%9A%B8</loc>');
    expect(robotsTxt()).toContain('Sitemap: https://visitholykorea.com/sitemap.xml');
  });
});

describe('cardMeta — 공유받은 세례명 카드의 미리보기', () => {
  const html = renderPage(template, cardMeta('ko', 'Andrew', '안드레아'));

  it('주소·제목·그림이 그 카드 것이다', () => {
    expect(html).toContain(
      '<link rel="canonical" href="https://visitholykorea.com/card/ko/Andrew" />',
    );
    expect(html).toContain('<title>「안드레아」 세례명 카드 | Visit Holy Korea</title>');
    expect(html).toContain(
      '<meta property="og:image" content="https://visitholykorea.com/baptism-cards/og/ko/Andrew.jpg" />',
    );
  });

  it('모르는 언어는 영어 문구로 떨어진다', () => {
    expect(cardMeta('xx', 'Andrew', 'Andrew').title).toBe(
      'Baptismal name card: Andrew | Visit Holy Korea',
    );
  });
});

describe('공유 미리보기 그림 (v7.0)', () => {
  it('사진이 없는 성지는 로고 대신 이름·지역 카드 그림을 쓴다', () => {
    const image = siteMeta(site).image;
    expect(image).not.toContain('logo.png');
    const q = new URL(image).searchParams;
    expect(new URL(image).pathname).toBe('/api/og');
    expect(q.get('title')).toBe('서짓골 성지');
    expect(q.get('sub')).toBe('충남');
  });

  it('사진이 있는 성지는 사진을 그대로 쓴다', () => {
    expect(siteMeta({ ...site, imageUrl: 'https://x/p.jpg' }).image).toBe('https://x/p.jpg');
  });
});

describe('guideMeta — 성지순례 안내 글', () => {
  it("제목에 '성지순례' 가 앞에 오고 본문이 HTML 에 들어간다", async () => {
    const { guideMeta } = await import('../scripts/lib/seo-pages');
    const meta = guideMeta();
    expect(meta.path).toBe('/guide');
    expect(meta.title.startsWith('성지순례')).toBe(true);
    expect(meta.bodyHtml).toContain('<h1>성지순례, 처음이라면</h1>');
    expect(meta.bodyHtml).toContain('미사 시간');
  });
});

describe('카드·지역·자주 묻는 질문 쪽 (2026-11-21 지시서 3호)', () => {
  it('영어 카드는 <html lang="en"> 이고 본문이 화면의 그림 설명·버튼 글이다', () => {
    const html = renderPage(template, cardMeta('en', 'Cecilia', 'Cecilia'));
    expect(html).toContain('<html lang="en">');
    expect(html).toContain('<h1>Card for the baptismal name Cecilia</h1>');
    expect(html).toContain('>Open visitholykorea.com</a>');
  });

  it('성지 쪽은 lang 을 따로 주지 않아 ko 그대로다', () => {
    expect(renderPage(template, siteMeta(site))).toContain('<html lang="ko">');
  });

  it('지역 쪽은 45km 안 성지만 가까운 순으로 넣고 제목이 첫 화면과 다르다', () => {
    const near: SeoSite = { ...site, id: 'a', name: '가까운 성지', lat: 37.57, lng: 126.98 };
    const mid: SeoSite = { ...site, id: 'b', name: '중간 성지', lat: 37.7, lng: 127.1 };
    const far: SeoSite = { ...site, id: 'c', name: '먼 성지', lat: 35.1, lng: 129.0 };
    const meta = regionMeta('서울', [far, mid, near]);
    expect(meta.title).toBe('서울에서 떠나는 성지순례 | Visit Holy Korea');
    expect(meta.bodyHtml.indexOf('가까운 성지')).toBeLessThan(meta.bodyHtml.indexOf('중간 성지'));
    expect(meta.bodyHtml).not.toContain('먼 성지');
    expect(meta.bodyHtml).toContain('2곳 · 서울에서 45km 안 · 전국 3곳 중');
  });

  it('자주 묻는 질문 쪽은 두 탭의 문답을 모두 넣고 FAQPage 구조화 데이터를 단다', () => {
    const meta = faqMeta();
    expect(meta.title).toBe('자주 묻는 질문 | Visit Holy Korea');
    expect(meta.bodyHtml).toContain('<h2>회원가입 및 로그인</h2>');
    expect(meta.bodyHtml).toContain('<h2>서비스 이용</h2>');
    expect(meta.jsonLd['@type']).toBe('FAQPage');
    expect((meta.jsonLd.mainEntity as unknown[]).length).toBeGreaterThan(4);
  });
});

describe('기능 화면 4곳·첫 화면·로그인·llms.txt·sitemap (2026-12-20 검색 노출 점검)', () => {
  const routes = [{ slug: 'a-course', title: '가 코스' }];
  const kinds = ['search', 'routes', 'nearby', 'compass'] as const;

  it('기능 화면 4곳은 제목·설명·canonical 이 서로 다르고 첫 화면과도 다르다', () => {
    const titles = kinds.map((k) => toolPageMeta(k, routes).title);
    expect(new Set(titles).size).toBe(4);
    for (const k of kinds) {
      const html = renderPage(template, toolPageMeta(k, routes));
      expect(html).toContain(`<link rel="canonical" href="https://visitholykorea.com/${k}" />`);
      expect(html).not.toContain('<title>성지순례 - 한국 천주교 성지 200여 곳');
      expect(html).toContain('<h1>');
    }
    expect(renderPage(template, toolPageMeta('routes', routes))).toContain('/routes/a-course');
  });

  it('첫 화면 본문에 소개·지역·코스 링크가 있고, Organization 에는 이름·로고가 있다', () => {
    const body = homeBodyHtml(routes);
    expect(body).toContain('<h1>');
    expect(body).toContain(`href="/region/${encodeURIComponent('충남')}"`);
    expect(body).toContain('href="/routes/a-course"');
    const org = organizationJsonLd();
    expect(org['@type']).toBe('Organization');
    expect(org.logo).toBe('https://visitholykorea.com/logo.png');
  });

  it('로그인 첫 HTML 은 noindex 이고 canonical 이 없다', () => {
    const html = renderPage(template, loginMeta());
    expect(html).toContain('<meta name="robots" content="noindex" />');
    expect(html).not.toContain('rel="canonical" href="https://visitholykorea.com/login"');
  });

  it('성지 페이지에는 noindex 가 없다', () => {
    expect(renderPage(template, siteMeta(site))).not.toContain('noindex');
  });

  it('sitemap 은 lastmod 를 달 수 있고, 안 주면 달지 않는다', () => {
    expect(sitemapXml(['/a'], '2026-12-20')).toContain('<lastmod>2026-12-20</lastmod>');
    expect(sitemapXml(['/a'])).not.toContain('lastmod');
  });

  it('llms.txt 에 대표 주소·성지 수·sitemap 이 있다', () => {
    const t = llmsTxt({ siteCount: 213, routes });
    expect(t).toContain('# 비지트홀리코리아');
    expect(t).toContain('213곳');
    expect(t).toContain('https://visitholykorea.com/sitemap.xml');
    expect(t).toContain('## English summary');
    expect(t).toContain('not affiliated');
    expect(t).not.toMatch(/WYD/);
    expect(t).toContain('/routes/a-course');
  });
});

describe('영어 성지 페이지', () => {
  const tr = {
    siteId: site.id,
    name: 'Solmoe Holy Ground',
    description: 'Birthplace of St. Andrew Kim Taegon.',
    addressRomanized: 'Dangjin, Chungnam',
    status: 'machine',
  };

  it('주소·언어·hreflang 짝이 영어 쪽에 달린다', () => {
    const html = renderPage(template, enSiteMeta(site, tr));
    expect(html).toContain('<html lang="en">');
    expect(html).toContain(
      `<link rel="canonical" href="https://visitholykorea.com/en/sites/${site.id}" />`,
    );
    expect(html).toContain(`hreflang="ko" href="https://visitholykorea.com/sites/${site.id}"`);
    expect(html).toContain(`hreflang="en" href="https://visitholykorea.com/en/sites/${site.id}"`);
    expect(html).toContain('Solmoe Holy Ground');
  });

  it('기계 번역이면 그렇게 밝히고, 검수본에는 밝히지 않는다', () => {
    expect(enSiteMeta(site, tr).bodyHtml).toContain('Machine-translated');
    expect(enSiteMeta(site, { ...tr, status: 'reviewed' }).bodyHtml).not.toContain(
      'Machine-translated',
    );
  });

  it('한국어 쪽은 영어가 있을 때만 hreflang 을 단다', () => {
    expect(siteMeta(site).alternates).toBeUndefined();
    expect(siteMeta(site, ['en']).alternates).toEqual(siteAlternates(site.id));
  });

  it('sitemap 에 언어 짝이 들어간다', () => {
    const xml = sitemapXml([`/sites/${site.id}`], undefined, {
      [`/sites/${site.id}`]: siteAlternates(site.id),
    });
    expect(xml).toContain('xmlns:xhtml=');
    expect(xml).toContain(`hreflang="en" href="https://visitholykorea.com/en/sites/${site.id}"`);
  });
});

describe('성지 페이지 사실 칸 — 전화·누리집, 미사 시간은 넣지 않음 (2026-12-26)', () => {
  const full: SeoSite = { ...site, phone: '(02)763-1570', homepageUrl: 'https://www.gahoe.or.kr' };

  it('전화·누리집이 구조화 데이터와 본문에 들어간다', () => {
    const html = renderPage(template, siteMeta(full));
    expect(html).toContain('"telephone":"(02)763-1570"');
    expect(html).toContain('"sameAs":["https://www.gahoe.or.kr"]');
    expect(html).toContain('rel="noopener">공식 누리집</a>');
  });

  it('미사 시간·openingHours 는 넣지 않는다', () => {
    const html = renderPage(template, siteMeta(full));
    expect(html).not.toContain('openingHours');
    expect(html).not.toContain('미사 시간</h2>');
  });

  it('http(s) 가 아닌 누리집 주소는 버린다', () => {
    const html = renderPage(template, siteMeta({ ...full, homepageUrl: 'javascript:alert(1)' }));
    expect(html).not.toContain('javascript:');
    expect(html).not.toContain('sameAs');
  });

  it('칸이 없는 옛 자료도 그대로 돌아간다', () => {
    expect(renderPage(template, siteMeta(site))).not.toContain('telephone');
  });
});

describe('스페인어 성지 페이지', () => {
  const tr = {
    siteId: site.id,
    name: 'Santuario de Solmoe',
    description: 'Lugar de nacimiento de san Andrés Kim Taegon.',
    addressRomanized: 'Dangjin, Chungnam',
    status: 'machine',
  };

  it('es 주소·언어와 en·es hreflang 짝이 달린다', () => {
    const html = renderPage(template, localSiteMeta(site, tr, 'es', ['en', 'es']));
    expect(html).toContain('<html lang="es">');
    expect(html).toContain(
      `<link rel="canonical" href="https://visitholykorea.com/es/sites/${site.id}" />`,
    );
    expect(html).toContain(`hreflang="en" href="https://visitholykorea.com/en/sites/${site.id}"`);
    expect(html).toContain(`hreflang="es" href="https://visitholykorea.com/es/sites/${site.id}"`);
    expect(html).toContain(`hreflang="ko" href="https://visitholykorea.com/sites/${site.id}"`);
  });

  it('기계 번역이면 스페인어로 밝힌다', () => {
    expect(localSiteMeta(site, tr, 'es').bodyHtml).toContain('Traducido automáticamente');
    expect(localSiteMeta(site, { ...tr, status: 'reviewed' }, 'es').bodyHtml).not.toContain(
      'Traducido automáticamente',
    );
  });

  it('영어 쪽도 스페인어 짝을 가리킨다', () => {
    const alts = siteAlternates(site.id, ['en', 'es']).map((a) => a.hreflang);
    expect(alts).toEqual(['ko', 'en', 'es', 'x-default']);
  });
});
