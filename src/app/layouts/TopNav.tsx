import { BookOpen, Menu } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { paths } from '@/app/routes/paths';
import { useSession } from '@/features/auth/hooks/use-session';
import { AiGuideSheet } from '@/features/ai-guide/components/AiGuideSheet';
import { MichaelIcon } from '@/shared/components/icons/MichaelIcon';
import { LanguagePicker } from '@/shared/i18n/LanguagePicker';
import { TextSizePicker } from '@/shared/i18n/TextSizePicker';
import { useSettings } from '@/shared/i18n/use-settings';

/** 헤더 높이 — 모바일 60px, 데스크톱(lg) 72px. 히어로가 그 아래로 완전히 내려가야 투명을 그만둔다. */
const HEADER_H = { base: 60, lg: 72 };

/**
 * 상단 내비게이션 — "웹 서비스형" 셸의 얼굴.
 *
 * 로고 + 글자크기 + 미카엘 + 언어, PC(lg 이상)에선 여기에 「기록」·더보기·로그인을 더한다.
 * PC 는 하단 탭(`BottomNav`)이 스스로 숨으므로(`lg:hidden`) 하단 탭이 늘 보여 주는 「기록」을
 * 여기서 똑같이 늘 보여 준다(2026-12-26, 아래 「기록」 주석 참고).
 *
 * 홈 화면만 투명 + `fixed` (2026-09-17 저녁) — 아래 100vw 히어로 슬라이드 위에 얹혀서 사진이
 * 헤더 뒤로 비친다. `sticky` 가 아니라 `BottomNav` 와 같은 `fixed` 를 쓴다 — 이 앱은 body 가
 * 아니라 `#app-scroll`(`ScrollShell`)을 스크롤시키는데, `overflow-auto` 조상은 `fixed` 만
 * 못 붙잡는다(`sticky`·`absolute` 는 그 상자와 같이 스크롤돼 버린다). `fixed` 라 레이아웃
 * 자리를 안 차지하므로 히어로가 화면 맨 위(0)부터 시작하고 헤더가 그 위에 뜬다.
 *
 * 하지만 `fixed` 는 스크롤해도 안 사라진다 — 히어로를 지나 흰 「성지 찾기」 카드까지 스크롤하면
 * 투명 유리 위의 흰 글자 로고가 흰 배경과 겹쳐 안 보이는 사고가 났다(실측). 그래서 히어로
 * (`#home-hero`)의 아래쪽 끝이 헤더 아래로 완전히 내려가면(`scrolled`) 다른 화면과 같은
 * 불투명 흰 배경으로 돌아간다 — 위치는 계속 `fixed` 로 두어(자리를 다시 차지하면 그만큼
 * 본문이 훌쩍 밀려 내려가 버벅여 보인다) 색만 바뀐다.
 *
 * 투명일 때 안의 버튼(글자크기·미카엘·언어)은 `onDark` 로 배경 없는 흰 테두리 + 흰 글자(그림자)로 바꿔 사진이
 * 밝든 어둡든 읽힌다 — 성지 상세 히어로의 뒤로가기·즐겨찾기 버튼과 같은 방식(`SiteDetailPage`).
 * 다른 화면은 그대로 `sticky` + 흰 배경 — 사진이 없어 투명하게 할 이유가 없다.
 *
 * 높이는 모바일 60px, 데스크톱 72px 로 고정한다(두 모드 공통) — 지도 화면이 이 높이를 빼서
 * 화면을 꽉 채우기 때문에(`MapPage`) 임의로 바꾸면 지도 2분할이 어긋난다.
 */
export function TopNav() {
  const { t } = useSettings();
  const { session } = useSession();
  const { pathname } = useLocation();
  const isHome = pathname === paths.home;
  const [scrolled, setScrolled] = useState(false);
  // 미카엘 순례 가이드 시트 — 헤더 아무 화면에서나 열 수 있게 여기서 상태를 들고 있는다(2026-09-18 되살림).
  const [aiOpen, setAiOpen] = useState(false);

  useEffect(() => {
    if (!isHome) {
      setScrolled(false);
      return;
    }
    const scrollEl = document.getElementById('app-scroll');
    if (!scrollEl) return;
    const onScroll = () => {
      const hero = document.getElementById('home-hero');
      // 홈은 lazy(Suspense) 라 처음 그릴 때 히어로가 아직 없을 수 있다 — 그 사이엔
      // 초기값(false, 투명)을 그대로 둔다. 0 으로 대신하면 "이미 지나갔다"로 잘못 읽어
      // 히어로가 뜨기도 전에 헤더가 불투명해진다(실측 — 데스크톱 1440px 새로고침).
      if (!hero) return;
      const headerH = window.innerWidth >= 1024 ? HEADER_H.lg : HEADER_H.base;
      setScrolled(hero.getBoundingClientRect().bottom <= headerH);
    };
    onScroll();
    scrollEl.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      scrollEl.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [isHome]);

  // 홈에서 히어로가 아직 헤더 아래로 보일 때만 투명 — 지나가면 다른 화면과 같은 흰 헤더
  const transparent = isHome && !scrolled;

  return (
    <>
      <header
        className={`${isHome ? 'fixed inset-x-0 top-0' : 'sticky top-0'} z-40 transition-colors duration-200 ${
          transparent ? 'bg-transparent' : 'border-b border-app-border bg-white'
        }`}
      >
        {/* 상단바는 내용이 아니라 틀이다 — 글자 크기를 키워도 틀의 간격은 px 로 고정해
          「대」에서 버튼들이 오른쪽으로 밀려 잘리지 않게 한다 (2026-09-12). */}
        <div className="mx-auto flex h-[60px] w-full max-w-[1200px] items-center gap-[12px] px-[12px] lg:h-[72px] lg:gap-[24px] lg:px-[20px]">
          {/* 로고 — 사장님이 만든 비둘기·십자가 마크 + 글자 (2026-09-12). 글자는 이미지가 아니라
            텍스트라 작은 화면에서도 선명하고, 마크 색(#04377C)에 맞췄다. 홈에서 사진 위에 뜰 때는
            마크에 옅은 그림자를, 글자는 흰색 + 그림자로 바꿔 사진이 밝아도 윤곽이 보이게 한다.
            그림자는 두 겹 — 넓고 옅은 것 하나로는 공세리성당(흰 하늘)에서 2.1:1 이었다(2026-09-21 실측).
            글자에 바싹 붙는 진한 테(0 0 2px)를 더해 어떤 사진에서도 윤곽이 남게 한다. */}
          <Link to={paths.home} className="flex shrink-0 items-center gap-[8px]" id="logo">
            <img
              src="/logo-mark-88.png"
              alt=""
              aria-hidden
              className={`h-[36px] w-auto lg:h-[40px] ${transparent ? 'drop-shadow-[0_1px_4px_rgba(0,0,0,0.5)]' : ''}`}
            />
            {/* 휴대폰에서는 두 줄(VisitHoly / Korea) — 한 줄로 길게 쓰면 옆 돋보기가 묻힌다
              (2026-09-13 사장님 요청). PC 는 자리가 넉넉하니 한 줄 그대로. */}
            <span
              className={`text-[13px] font-extrabold leading-[1.05] tracking-tight transition-colors duration-200 lg:hidden ${
                transparent
                  ? 'text-white [text-shadow:0_0_2px_rgba(0,0,0,0.9),0_1px_6px_rgba(0,0,0,0.55)]'
                  : 'text-brand-blue'
              }`}
              aria-label="VisitHoly Korea"
            >
              VisitHoly
              <br />
              Korea
            </span>
            <span
              className={`hidden text-[19px] font-extrabold tracking-tight transition-colors duration-200 lg:inline ${
                transparent
                  ? 'text-white [text-shadow:0_0_2px_rgba(0,0,0,0.9),0_1px_6px_rgba(0,0,0,0.55)]'
                  : 'text-brand-blue'
              }`}
            >
              VisitHolyKorea
            </span>
          </Link>

          <div className="ml-auto flex shrink-0 items-center gap-[8px] lg:gap-[12px]">
            {/* 글자 크기 — 예전엔 데스크톱에만 있던 켬/끔 버튼. 휴대폰에서도 보이게 하고
              누르면 옆에 소·중·대가 펼쳐진다 (2026-09-12). */}
            <TextSizePicker variant={transparent ? 'onDark' : 'default'} />

            {/* 미카엘 순례 가이드 — 재기획(2026-09-14)에서 정확성·비용 안전장치가 갖춰지기 전까지
              숨겨 뒀던 것을, 검색 정확도·Gemini 한도 안내를 고친 뒤(PR #40, 2026-09-17)
              되살린다(사장님 지적, 2026-09-18). 글자크기·언어 버튼과 같은 자리에 둔다. */}
            <button
              type="button"
              onClick={() => setAiOpen(true)}
              className={
                transparent
                  ? 'flex h-[44px] shrink-0 cursor-pointer items-center gap-1 whitespace-nowrap rounded-lg border-[1.5px] border-white/40 bg-transparent [text-shadow:0_1px_3px_rgba(0,0,0,0.6)] px-[10px] text-[14px] font-bold text-white transition-colors hover:bg-white/15 focus-visible:outline-white'
                  : 'flex h-[44px] shrink-0 cursor-pointer items-center gap-1 whitespace-nowrap rounded-lg border-[1.5px] border-app-border bg-white px-[10px] text-[14px] font-bold text-brand-blue transition-colors hover:bg-app-bg'
              }
              id="ai-guide-toggle"
            >
              <MichaelIcon size={18} aria-hidden />
              {t('aiGuideNavLabel')}
            </button>

            {/* 언어 선택 — 2026-09-18에 "더보기에서도 바꿀 수 있다"는 이유로 뺐던 것을
              되살린다(2026-09-19, 다국어화 재착수 4-1) — 헤더·더보기 양쪽에서 바로 바꿀 수
              있어야 한다는 2026-09-08 원래 결정으로 되돌아간다. 목록은 ENABLED_LANGUAGES
              (2026-09-20 콘텐츠 번역이 끝나 여섯 개 전부). 모바일에서도 삼선 메뉴를 열지 않고 바로 바꿀 수 있어야 해서
              데스크톱 전용(`lg:flex`) 밖, 늘 보이는 자리에 둔다. */}
            <LanguagePicker variant={transparent ? 'onDark' : 'default'} />

            {/* PC 「더보기」(햄버거) — 로그인 여부와 무관하게 항상 보인다(사장님 지적,
              2026-09-19). 하단 탭은 PC 에서 스스로 숨고(`lg:hidden`, `BottomNav.tsx`) 그
              자리를 TopNav 가 대신하기로 돼 있었는데, 로그인 전에는 더보기로 가는 길이
              PC 에 아예 없었다 — 언어·글자 크기·FAQ·약관처럼 로그인과 무관한 항목이
              더보기 안에 있는데도 막혀 있었다. */}
            <div className="hidden items-center gap-[8px] lg:flex">
              {/* 「기록」 — 폰 하단 탭의 솟은 둥근 단추(`BottomNav`)를 PC 헤더로 옮긴 모양
                (사장님 지시, 2026-12-26 «모바일처럼 다른 버튼과 다르게 돋보이게»).
                - 다른 헤더 단추(44px 네모)보다 큰 64px 동그라미 + 아이콘 위·글자 아래 + 그림자.
                  헤더 높이 72px 안에 들어가는 가장 큰 크기다(72px 은 지도 화면이 빼서 쓰는 값이라 못 바꾼다).
                  바로 옆 «로그인»은 테두리 단추로 낮춰 «기록»이 헤더에서 가장 눈에 띄게 한다.
                - 평소엔 흰 바탕 + 남색 테두리, 기록 화면에 들어가면 남색으로 채운다 — 폰과 같은 규칙
                  («홈이 선택된 건지 기록이 선택된 건지 헷갈린다» 9/16 지적).
                - 흰 바탕이 불투명해 홈의 사진(투명 헤더) 위에서도 그대로 읽힌다. 거기선 그림자만 더 진하게.
                - 글자는 px — 헤더는 틀이라 글자 크기 «대»에서도 동그라미 밖으로 넘치지 않게 한다(2026-09-12 원칙).
                로그인 전에도 늘 보인다(2026-12-26) — 누르면 기록 화면이 로그인 안내를 보여 준다. */}
              <NavLink
                to={paths.records}
                className="flex shrink-0 items-center justify-center rounded-full focus-visible:outline-offset-2"
                id="topnav-records"
                aria-label={t('record')}
              >
                {({ isActive }) => (
                  <span
                    className={`flex h-[64px] w-[64px] flex-col items-center justify-center gap-[2px] rounded-full transition-transform hover:-translate-y-[1px] active:scale-95 ${
                      transparent
                        ? 'shadow-[0_6px_18px_rgba(0,0,0,0.45)]'
                        : 'shadow-[0_6px_18px_rgba(31,47,85,0.28)]'
                    } ${
                      isActive
                        ? 'border-[3px] border-white bg-brand-blue text-white'
                        : 'border-[3px] border-brand-blue bg-white text-brand-blue'
                    }`}
                  >
                    <BookOpen size={24} strokeWidth={2.25} aria-hidden />
                    <span
                      className={`font-bold leading-none ${
                        // 「Registro」(es·pt, 8자)는 동그라미보다 넓다 — 폰과 같이 긴 글자만 줄인다
                        t('record').length > 7
                          ? 'text-[10.5px] tracking-tighter'
                          : 'text-[12px] tracking-tight'
                      }`}
                    >
                      {t('record')}
                    </span>
                  </span>
                )}
              </NavLink>
              <Link
                to={paths.menu}
                aria-label={t('moreTab')}
                title={t('moreTab')}
                className={
                  transparent
                    ? 'flex h-[44px] w-[44px] shrink-0 items-center justify-center rounded-lg border-[1.5px] border-white/40 bg-transparent [text-shadow:0_1px_3px_rgba(0,0,0,0.6)] text-white transition-colors hover:bg-white/15 focus-visible:outline-white'
                    : 'flex h-[44px] w-[44px] shrink-0 items-center justify-center rounded-lg border-[1.5px] border-app-border bg-white text-brand-blue transition-colors hover:bg-app-bg'
                }
                id="topnav-more"
              >
                <Menu size={20} aria-hidden />
              </Link>
              {!session && (
                // 로그인은 테두리 단추 — 남색 채움이면 옆의 둥근 «기록»과 무게가 같아져 «기록»이
                // 덜 돋보인다(사장님 «로그인도 바꿔», 2026-12-26). 흰 헤더에선 남색 테두리·남색 글자,
                // 홈 사진 위(투명)에선 옆 단추들처럼 흰 테두리·흰 글자(그림자)로 읽히게 한다.
                <Link
                  to={paths.login}
                  className={
                    transparent
                      ? 'flex h-[44px] shrink-0 items-center whitespace-nowrap rounded-lg border-[1.5px] border-white/80 bg-transparent px-5 text-[15px] font-bold text-white [text-shadow:0_1px_3px_rgba(0,0,0,0.6)] transition-colors hover:bg-white/15 focus-visible:outline-white'
                      : 'flex h-[44px] shrink-0 items-center whitespace-nowrap rounded-lg border-[1.5px] border-brand-blue bg-white px-5 text-[15px] font-bold text-brand-blue transition-colors hover:bg-app-bg'
                  }
                  id="topnav-login"
                >
                  {t('login')}
                </Link>
              )}
            </div>
          </div>
        </div>
      </header>
      <AiGuideSheet isOpen={aiOpen} onClose={() => setAiOpen(false)} />
    </>
  );
}
