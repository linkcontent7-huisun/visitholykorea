import { useEffect, useRef } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { paths } from '@/app/routes/paths';
import { InstallBanner } from '@/shared/components/ui/InstallBanner';
import { SearchInstallHint } from '@/shared/components/ui/SearchInstallHint';
import { useFillSignupLanguage } from '@/features/auth/hooks/use-fill-lang';
import { pingVisitOncePerDay } from '@/features/counters/lib/visit-ping';
import { UpdateBanner } from '@/shared/components/ui/UpdateBanner';
import { useSettings } from '@/shared/i18n/use-settings';
import { createQuietReloader, reloadIfUpdateReady } from '@/shared/lib/update-reload';
import { BottomNav } from './BottomNav';
import { TopNav } from './TopNav';

/**
 * 앱 셸 — "웹 서비스형"(시안 1b).
 *
 * 예전에는 데스크톱에서도 본문을 `max-w-lg`(512px)로 묶고 바깥을 회색으로 칠해
 * **휴대폰 화면을 크게 보여주는** 형태였다. 이제 상단 내비 + 최대 1200px 본문의
 * 웹 서비스 구조로 바꾼다. 폭 판단은 CSS(브레이크포인트)가 하고, JS는 쓰지 않는다 —
 * JS로 판단하면 새로고침할 때 레이아웃이 한 번 깜빡인다.
 *
 * 본문 폭 제한은 각 화면이 `PageContainer` 로 직접 건다. 셸이 폭을 묶어 버리면
 * 지도 2분할처럼 화면을 꽉 채워야 하는 화면을 만들 수 없다.
 */

/**
 * 모바일에서 하단 탭을 유지할지.
 *
 * 시안 1b 는 데스크톱에서 하단 탭을 상단 내비로 옮기는 안이다. 모바일까지 탭을
 * 없애면 고령 순례자에게 익숙한 위치의 조작을 한꺼번에 빼앗게 되므로,
 * **모바일은 하단 탭을 그대로 두고 데스크톱만 상단 내비로 간다**(1024px 이상에서
 * BottomNav 는 스스로 숨는다). 모바일에서도 상단 메뉴만 쓰기로 결정하면
 * 이 값을 false 로 바꾸면 된다 — 다른 곳은 손대지 않아도 된다.
 */
const KEEP_BOTTOM_NAV_ON_MOBILE = true;

export function AppLayout() {
  const { pathname } = useLocation();
  const { t } = useSettings();
  useFillSignupLanguage();

  // 하루 방문 수(개인정보 없음) — 이 기기에서 오늘 처음 열었을 때만 1 올린다. 관리자 화면에서만 보인다.
  useEffect(() => {
    pingVisitOncePerDay();
  }, []);

  // 막 열었거나 다시 돌아온 뒤 15초 안에 새 판이 오고, 그동안 아무것도 누르거나 적지 않았으면 바로 바꾼다
  // (2026-12-30 — 배포 뒤 처음 연 홈이 그 방문 내내 옛 판이었다).
  useEffect(() => {
    const quiet = createQuietReloader();
    quiet.tryReload();
    return quiet.stop;
  }, []);

  // 새 판이 와 있으면 화면을 옮기는 이 순간에 새로고침한다(쓰던 칸을 지우지 않게, 2026-11-22).
  // 처음 그릴 때는 건너뛴다 — 그때는 막 열린 화면이다.
  const firstPath = useRef(true);
  useEffect(() => {
    if (firstPath.current) {
      firstPath.current = false;
      return;
    }
    reloadIfUpdateReady();
  }, [pathname]);

  return (
    <div className="flex min-h-full flex-col bg-app-bg font-sans text-app-text selection:bg-brand-violet/20">
      {/* 키보드·스크린리더 사용자가 상단 메뉴를 건너뛰고 본문으로 — 포커스될 때만 보인다 */}
      <a href="#main-content" className="skip-link">
        {t('skipToContent')}
      </a>
      <TopNav />
      {/* 「홈 화면에 추가」 조용한 배너 — 설치 가능한 환경·두 번째 화면부터·7일 쿨다운.
          더보기에는 「홈화면 추가」 항목이 이미 맨 위에 있어 같은 화면에서 두 번 권하지 않는다(디자인 비평, 2026-09-21).
          (조회 수는 배너 안에서 세므로 더보기는 셈에서 빠진다 — 두 번째 화면 조건에 영향은 없다.) */}
      {pathname !== paths.menu && <InstallBanner pathname={pathname} />}

      {/* 하단 탭이 가리는 만큼만 모바일에서 아래 여백을 준다 */}
      <main
        id="main-content"
        tabIndex={-1}
        className={`flex-1 outline-none ${KEEP_BOTTOM_NAV_ON_MOBILE && pathname !== paths.install ? 'pb-[70px] lg:pb-0' : ''}`}
      >
        <Outlet />
      </main>

      {/* 홈 화면 추가 안내(/install)에서는 하단 탭을 숨긴다 — 네이버·삼성 인터넷·카카오톡은 맨 아래에
          자기 막대가 있어, 우리 「더보기」(≡)와 겹쳐 보이면 안내의 단추를 잘못 누른다(2026-12-26 사장님 폰) */}
      {KEEP_BOTTOM_NAV_ON_MOBILE && pathname !== paths.install && <BottomNav />}
      {/* 구글·네이버 검색으로 처음 온 휴대폰에 한 번만 — 홈 화면 추가 안내(2026-12-26) */}
      <SearchInstallHint pathname={pathname} />
      <UpdateBanner />
    </div>
  );
}
