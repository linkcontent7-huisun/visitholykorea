import { lazy, Suspense, type ReactNode } from 'react';
import { useEffect } from 'react';
import { createBrowserRouter, Navigate, Outlet, useParams } from 'react-router-dom';
import { unpackCard } from '@/features/christmas-card/name';
import { ScrollShell } from '@/app/layouts/ScrollShell';
import { DocumentTitleSync } from './DocumentTitleSync';
import { AppLayout } from '@/app/layouts/AppLayout';
import { LoadingSpinner } from '@/shared/components/ui/LoadingSpinner';
import { PROGRAMS_HIDDEN, SUBMISSION_MODE } from '@/shared/lib/feature-flags';
import { paths } from './paths';
import { useSettings } from '@/shared/i18n/use-settings';
import { LoginEntry } from './LoginEntry';

// 첫 화면 이후의 페이지는 필요할 때 내려받는다(초기 로딩 시간 단축).
const HomePage = lazy(() => import('@/pages/HomePage'));
const MapPage = lazy(() => import('@/pages/MapPage'));
const RecordsPage = lazy(() => import('@/pages/RecordsPage'));
const RecordDetailPage = lazy(() => import('@/pages/RecordDetailPage'));
const MenuPage = lazy(() => import('@/pages/MenuPage'));
const AccountPage = lazy(() => import('@/pages/AccountPage'));
const SiteDetailPage = lazy(() => import('@/pages/SiteDetailPage'));
const SearchPage = lazy(() => import('@/pages/SearchPage'));
const RoutesPage = lazy(() => import('@/pages/RoutesPage'));
const RouteDetailPage = lazy(() => import('@/pages/RouteDetailPage'));
const CompassPage = lazy(() => import('@/pages/CompassPage'));
const PrivacyPage = lazy(() => import('@/pages/PrivacyPage'));
const RegionLandingPage = lazy(() => import('@/pages/RegionLandingPage'));
const NearbyPage = lazy(() => import('@/pages/NearbyPage'));
const LoginPage = lazy(() => import('@/pages/LoginPage'));
const ResetPasswordPage = lazy(() => import('@/pages/ResetPasswordPage'));
const TermsPage = lazy(() => import('@/pages/TermsPage'));
const FaqPage = lazy(() => import('@/pages/FaqPage'));
const GuidePage = lazy(() => import('@/pages/GuidePage'));
const InstallPage = lazy(() => import('@/pages/InstallPage'));
const ProgramApplyPage = lazy(() => import('@/pages/ProgramApplyPage'));
const NotFoundPage = lazy(() => import('@/pages/NotFoundPage'));
const BaptismCardPage = lazy(() => import('@/pages/BaptismCardPage'));
const NewYearCardPage = lazy(() => import('@/pages/NewYearCardPage'));
const NewsUnsubscribePage = lazy(() => import('@/pages/NewsUnsubscribePage'));
/** 새해 카드 짧은 링크 `/ny/<코드>`(·`/ny/<코드>/<언어>`) — 서버가 못 받아 앱이 열렸을 때(옛 서비스워커)도 카드로 옮긴다 */
function NewYearShortLink() {
  const { code = '' } = useParams();
  const q = new URLSearchParams({
    from: 'kakao',
    g: code.replace(/[^0-9a-fA-F]/g, '').slice(0, 8),
  });
  return <Navigate to={`${paths.newYear}?${q.toString()}`} replace />;
}
function ChristmasShortLink({ kind }: { kind: 'g' | 'c' }) {
  const { code = '' } = useParams();
  const q = new URLSearchParams({ from: 'kakao' });
  if (kind === 'g') q.set('g', code.replace(/[^0-9a-fA-F]/g, '').slice(0, 8));
  else {
    const { name, prayer } = unpackCard(code);
    if (name) q.set('n', name);
    if (prayer) q.set('p', prayer);
  }
  return <Navigate to={`/christmas?${q.toString()}`} replace />;
}
/**
 * 검색 결과로 들어오는 영어 주소(`/en/sites/<id>`) — 영어로 바꾼 뒤 앱의 성지 화면으로 보낸다.
 * 정적 영어 페이지(scripts/seo-prerender.ts)가 같은 주소에 있으므로, 앱이 뜨면 404 가 아니라 상세로 간다.
 */
function EnglishSiteEntry() {
  const { siteId = '' } = useParams();
  const { setLanguage } = useSettings();
  useEffect(() => {
    setLanguage('en');
  }, [setLanguage]);
  return <Navigate to={paths.siteDetail(siteId)} replace />;
}
const ChristmasCardPage = lazy(() => import('@/pages/ChristmasCardPage'));
// 관리자 콘솔 — 순례자 화면과 함께 내려받지 않도록 여기서도 lazy 로 둔다.
const AdminPage = lazy(() => import('@/pages/AdminPage'));
const AdminSitePage = lazy(() => import('@/pages/AdminSitePage'));

function withSuspense(node: ReactNode) {
  return <Suspense fallback={<LoadingSpinner />}>{node}</Suspense>;
}

/**
 * 라우트 오류의 마지막 안전망.
 *
 * 대부분의 청크 로딩 실패는 main.tsx 의 `vite:preloadError` 새로고침이 먼저
 * 처리한다. 그래도 여기까지 온 오류에게 개발자용 영어 화면 대신
 * 사용자 언어로 된 출구를 준다 — 설문 링크로 처음 온 분이 보는 화면일 수 있다.
 */
function RouteErrorPage() {
  const { t } = useSettings();
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-app-bg px-8 text-center">
      <p className="text-4xl">🕯️</p>
      <h1 className="font-display text-[1.625rem] leading-tight text-app-text">
        {t('routeErrorTitle')}
      </h1>
      <p className="text-base leading-relaxed text-app-text-muted">
        {t('routeErrorBody')}
        <br />
        {t('routeErrorHint')}
      </p>
      <button
        onClick={() => window.location.reload()}
        className="inline-flex min-h-12 items-center justify-center rounded-lg bg-brand-blue px-6 text-base font-bold text-white transition-colors hover:bg-brand-blue/90"
      >
        {t('routeErrorReload')}
      </button>
      <a
        href="/"
        className="inline-flex min-h-11 items-center text-base font-bold text-app-text-muted underline underline-offset-4"
      >
        {t('backToHome')}
      </a>
    </div>
  );
}

/**
 * 경로 없는 최상위 껍데기.
 *
 * 모든 라우트(하단 탭 있는 화면 + 전체 화면 화면)를 `ScrollShell` 한 상자 안에서
 * 스크롤시킨다 — 페이지를 옮기면 맨 위에서 시작하고, 뒤로가기로 돌아오면 있던 위치를
 * 복원한다. body 를 스크롤시키지 않는 이유는 ScrollShell 에 적혀 있다.
 */
function RootRoute() {
  return (
    <ScrollShell>
      <DocumentTitleSync />
      <Outlet />
    </ScrollShell>
  );
}

export const router = createBrowserRouter([
  {
    // 경로 없는 최상위 — 모든 화면의 오류가 여기 errorElement 로 모인다
    element: <RootRoute />,
    errorElement: <RouteErrorPage />,
    children: [
      {
        // 하단 탭이 있는 기본 화면들
        element: <AppLayout />,
        children: [
          { path: paths.home, element: withSuspense(<HomePage />) },
          // 전국 지도는 배경 지도 없이 점만 찍는 보류 화면이라 제출판에서는 성지 찾기로 보낸다 (사장님 결정 2026-09-21).
          // 코드는 그대로 두고 플래그로만 감춘다 — 다음 버전에서 다시 켠다.
          {
            path: paths.map,
            element: SUBMISSION_MODE ? (
              <Navigate to={paths.search} replace />
            ) : (
              withSuspense(<MapPage />)
            ),
          },
          // 「탐색」은 성지 찾기(검색 + 교구·행정지역 필터)로 흡수됐다 (재기획 2026-09-14)
          { path: paths.explore, element: <Navigate to={paths.search} replace /> },
          { path: paths.records, element: withSuspense(<RecordsPage />) },
          { path: paths.recordDetailPattern, element: withSuspense(<RecordDetailPage />) },
          { path: paths.menu, element: withSuspense(<MenuPage />) },
          { path: paths.account, element: withSuspense(<AccountPage />) },
          // 둘러보기 화면들 — 예전엔 전체 화면 그룹에 있어 순례 코스·마음 나침반을 누르면
          // 헤더·하단 탭이 통째로 사라져 "새 창이 뜬 것"처럼 보였다 (T-021, 2026-09-14).
          // 되돌아갈 수단이 「← 뒤로」 글자 하나뿐이라 PC 에서 특히 길을 잃었다.
          { path: paths.routes, element: withSuspense(<RoutesPage />) },
          { path: paths.routeDetailPattern, element: withSuspense(<RouteDetailPage />) },
          { path: paths.search, element: withSuspense(<SearchPage />) },
          { path: paths.compass, element: withSuspense(<CompassPage />) },
          // 옛 이름·옛 기능의 주소는 버리지 않고 안내한다 — 밖에 퍼진 링크가 죽으면 안 된다.
          // 고요 속으로(/quiet)는 「오늘의 성지 일정」이 자리를 이어받았다 (2026-09-15 팀 결정).
          { path: paths.quiet, element: <Navigate to={paths.compass} replace /> },
          { path: paths.alternatives, element: <Navigate to={paths.compass} replace /> },
          // 옛 AI 가이드 주소 — 미카엘은 살아 있으므로(사장님 9/20 결정) 홈에서 바로 연다
          { path: paths.aiGuide, element: <Navigate to={`${paths.home}?ai=1`} replace /> },
          { path: paths.privacy, element: withSuspense(<PrivacyPage />) },
          { path: paths.regionPattern, element: withSuspense(<RegionLandingPage />) },
          { path: paths.nearby, element: withSuspense(<NearbyPage />) },
          { path: paths.faq, element: withSuspense(<FaqPage />) },
          { path: paths.guide, element: withSuspense(<GuidePage />) },
          { path: paths.install, element: withSuspense(<InstallPage />) },
          { path: paths.newsUnsubscribe, element: withSuspense(<NewsUnsubscribePage />) },
          { path: paths.terms, element: withSuspense(<TermsPage />) },
          // 성지 상세도 상단바·하단 탭 안에서 뜬다 (2026-09-17 사장님 지시). 전엔 큰 사진 히어로를 위해
          // 전체 화면이었는데, 상세에서 다른 탭으로 못 가고 헤더가 사라져 길을 잃었다.
          { path: paths.siteDetailPattern, element: withSuspense(<SiteDetailPage />) },
          // 체험여행 접수는 숨김 스위치가 켜져 있으면 첫 화면으로 보낸다 (2026-11-11)
          {
            path: paths.programApplyPattern,
            element: PROGRAMS_HIDDEN ? (
              <Navigate to={paths.home} replace />
            ) : (
              withSuspense(<ProgramApplyPage />)
            ),
          },
        ],
      },
      // 하단 탭 없이 전체 화면으로 뜨는 화면들 — 로그인·관리자·404 만
      { path: paths.login, element: <LoginEntry>{withSuspense(<LoginPage />)}</LoginEntry> },
      { path: paths.resetPassword, element: withSuspense(<ResetPasswordPage />) },
      // 공유받은 세례명 카드 — 카드 한 장과 「사이트 열기」 버튼만 있는 전체 화면
      { path: paths.baptismCardPattern, element: withSuspense(<BaptismCardPage />) },
      // 성탄 카드 — 3D 를 부르지 않는 가벼운 한 장(2026-12-22)
      { path: '/christmas', element: withSuspense(<ChristmasCardPage />) },
      // 새해 카드 — 성탄 카드와 같은 한 장, 6개 언어(2026-12-27)
      { path: paths.newYear, element: withSuspense(<NewYearCardPage />) },
      { path: paths.newYearGiftPattern, element: <NewYearShortLink /> },
      { path: '/ny/:code/:lang', element: <NewYearShortLink /> },
      // 성탄 선물 짧은 링크 — 보통은 서버가 처리하지만, 옛 서비스워커가 앱 셸을 내줘도 «길을 찾을 수 없습니다» 로 가지 않게 앱 안에서도 같은 곳으로 옮긴다(2026-12-24)
      { path: '/en/sites/:siteId', element: <EnglishSiteEntry /> },
      { path: '/g/:code', element: <ChristmasShortLink kind="g" /> },
      { path: '/c/:code', element: <ChristmasShortLink kind="c" /> },
      // 심사 중에는 제출판에서 관리자 주소까지 막았다(T-013). 10/31 동결 해제 — 사장님이 미사 시간 등을
      // 직접 확인·수정해야 하므로 다시 연다. 실제로 고칠 수 있는지는 DB 권한(RLS)이 정한다.
      { path: paths.admin, element: withSuspense(<AdminPage />) },
      { path: paths.adminSitePattern, element: withSuspense(<AdminSitePage />) },
      { path: '*', element: withSuspense(<NotFoundPage />) },
    ],
  },
]);
