/**
 * 라우트 경로를 문자열로 흩어 놓지 않기 위한 단일 출처.
 * 경로를 바꿀 때 이 파일만 고치면 되고, 오타는 타입 검사에서 걸린다.
 */
export const paths = {
  home: '/',
  map: '/map',
  explore: '/explore',
  records: '/records',
  recordDetail: (id: string) => `/records/${id}`,
  recordDetailPattern: '/records/:stampId',
  menu: '/menu',
  /** 계정 설정 — 더보기 맨 위 프로필 카드의 톱니바퀴 단추 (2026-09-18) */
  account: '/account',
  search: '/search',
  login: '/login',
  /** 비밀번호 재설정 메일의 링크가 돌아오는 곳 (2026-11-01) */
  resetPassword: '/reset-password',
  /** 마음 나침반 — 질문으로 성지를 찾아주는 화면 */
  compass: '/compass',
  siteDetail: (id: string) => `/sites/${id}`,
  siteDetailPattern: '/sites/:siteId',
  /** 이용약관 */
  terms: '/terms',
  /** 자주 묻는 질문 */
  faq: '/faq',
  guide: '/guide',
  /**
   * 홈 화면에 추가 안내 — 카톡·문자로 보내는 링크(2026-12-26). 받는 사람의 브라우저에 맞는 방법이 바로 뜬다.
   * `shared/lib/install-guide.ts` 의 INSTALL_PATH 와 같아야 한다(시험이 지킴).
   */
  install: '/install',
  /** 새해 카드 (2026-12-27) — 1월 1일(KST)부터 설 연휴까지 홈 입구가 성탄 카드 대신 이곳으로 잇는다 */
  newYear: '/newyear',
  /** 새해 카드 짧은 링크 `/ny/<코드>` (서버가 미리보기를 만든 뒤 /newyear?g= 로 옮긴다) */
  newYearGiftPattern: '/ny/:code',
  /** 가입 창을 «가입» 쪽으로 바로 연다 — 카드 화면의 «가입하고 …» 단추 */
  signup: '/login?signup=1',
  /** 소식 메일 그만 받기 — 로그인 없이 이메일만으로(정보통신망법 제50조 제5항) */
  newsUnsubscribe: '/news/unsubscribe',
  /**
   * 고요 속으로 — 공모전 대표 기능. 관광지·지역 검색 → 예상 붐빔 → 비교적 한적한 성지.
   * 예전 「붐빔 피하기」(/alternatives)와 같은 기능이라 하나로 합쳤다(2026-09-14). 옛 주소는 리다이렉트.
   */
  quiet: '/quiet',
  alternatives: '/alternatives',
  /** AI 가이드의 옛 진입 주소 — 홈으로 보내 미카엘 시트를 바로 연다(`?ai=1`) */
  aiGuide: '/ai-guide',
  /** 개인정보 안내 */
  privacy: '/privacy',
  /**
   * 시·도 랜딩 — 지자체·지역 기관에 건네는 링크(예: `/region/대전`).
   * 17개 시·도 전부에 같은 화면이 뜬다. 한 지역만 따로 만들지 않는다.
   */
  /** 여기에서 가장 가까운 성지·성당 — 현재 위치 기준 전체 목록 */
  nearby: '/nearby',
  region: (region: string) => `/region/${encodeURIComponent(region)}`,
  regionPattern: '/region/:region',
  /** 순례 코스 — 박해 사건·인물 축으로 성지를 잇는 길 */
  routes: '/routes',
  routeDetail: (slug: string) => `/routes/${slug}`,
  routeDetailPattern: '/routes/:routeSlug',
  /**
   * 관리자 콘솔 — 어디에도 링크하지 않는다(권한 있는 사람만 「더보기」에 뜬다).
   * 주소를 안다고 들어와지지도 않는다. 권한 판단은 DB 가 한다.
   */
  /** 체험여행 프로그램 접수 (2026-11-03 본선 시연) */
  programApply: (slug: string) => `/programs/${slug}/apply`,
  programApplyPattern: '/programs/:programSlug/apply',
  /**
   * 3D 가상 순례 — 별도 Vercel 프로젝트(visitholykorea-visit)를 vercel.json rewrite 로 /visit/ 아래에 붙였다(2026-11-09).
   * SPA 라우트가 아니므로 `<Link>` 대신 `<a href>` 로 페이지 전체를 이동한다. `from` 은 어디서 들어왔는지(home·site).
   */
  virtualTour: (space: string, from: 'home' | 'site') => `/visit/?space=${space}&from=${from}`,
  /**
   * 세례명 카드 한 장의 주소 — 공유로 받은 사람이 들어오는 곳(2026-11-11).
   * 언어를 주소에 넣는 이유: 메신저 미리보기(OG)는 주소마다 따로 구워 두기 때문이다(scripts/seo-prerender.ts).
   */
  baptismCard: (language: string, slug: string) => `/card/${language}/${slug}`,
  baptismCardPattern: '/card/:language/:slug',
  admin: '/admin',
  adminSite: (id: string) => `/admin/sites/${id}`,
  adminSitePattern: '/admin/sites/:siteId',
} as const;
