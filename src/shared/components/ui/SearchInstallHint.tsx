// 🔒 2026-12-27 사장님 지시: 「홈 화면 추가」 코드는 사장님 허락 없이 고치지 않는다. 이유·지킴이 시험은 docs/40-knowledge/보호-목록.md
import { X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSettings } from '@/shared/i18n/use-settings';
import { cameFromSearch, getGuideKind, INSTALL_PATH } from '@/shared/lib/install-guide';
import { promptInstall } from '@/shared/lib/install-prompt';

/**
 * 구글·네이버 검색으로 처음 들어온 휴대폰에 「홈 화면에 추가」를 **한 번만** 작게 알린다 (2026-12-26 사장님 요청).
 *
 * - 본문을 가리지 않게 하단 탭(가운데 「기록」 단추가 위로 솟아 있어 96px) 위에 한 줄 카드로 뜨고, 닫기(×)나 화면 이동이면 사라진다.
 * - 이 기기에서 한 번 보이면 다시 띄우지 않는다(localStorage). 보이는 순간 위쪽 조용한 배너(InstallBanner)의 7일 쉼도 건다.
 * - 크롬·삼성 인터넷이 설치 창을 주면 단추가 곧바로 설치 창을 연다. 아니면 `/install` 안내로 간다.
 * - 이미 설치했거나 PC 면 띄우지 않는다.
 */
const SHOWN_KEY = 'vhk-install-search-hint-shown';
const BANNER_DISMISS_KEY = 'vhk-install-banner-dismissed-at';

function alreadyShown(): boolean {
  try {
    return localStorage.getItem(SHOWN_KEY) === '1';
  } catch {
    return true; // 저장을 못 하면 매번 뜰 수 있으니 아예 띄우지 않는다
  }
}

export function SearchInstallHint({ pathname }: { pathname: string }) {
  const { t } = useSettings();
  const navigate = useNavigate();
  const [visible, setVisible] = useState(false);
  const [firstPath] = useState(pathname);

  // 처음 그릴 때 한 번만 판단한다 — 검색에서 넘어온 그 첫 화면에서만
  useEffect(() => {
    const kind = getGuideKind();
    if (kind === 'installed' || kind === 'desktop') return;
    if (pathname === INSTALL_PATH || alreadyShown()) return;
    if (!cameFromSearch(document.referrer, navigator.userAgent)) return;
    try {
      localStorage.setItem(SHOWN_KEY, '1');
      // 같은 날 위쪽 배너로 또 권하지 않는다 — 한 번 알렸으면 7일 쉰다
      localStorage.setItem(BANNER_DISMISS_KEY, String(Date.now()));
    } catch {
      /* 못 써도 이번 한 번은 보인다 */
    }
    setVisible(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- 첫 화면에서 한 번만
  }, []);

  // 다른 화면으로 옮기면 접는다 — 순례자가 하던 일을 따라다니지 않게
  useEffect(() => {
    if (pathname !== firstPath) setVisible(false);
  }, [pathname, firstPath]);

  if (!visible) return null;

  const close = () => setVisible(false);

  const onCta = async () => {
    if (getGuideKind() === 'prompt') {
      await promptInstall();
      close();
      return;
    }
    close();
    navigate(INSTALL_PATH);
  };

  return (
    <aside
      role="region"
      aria-label={t('installBannerTitle')}
      id="search-install-hint"
      className="fixed bottom-[calc(96px+env(safe-area-inset-bottom))] left-1/2 z-30 flex w-[calc(100%-1.5rem)] max-w-md -translate-x-1/2 items-center gap-2 rounded-lg border border-brand-blue/20 bg-white py-2 pl-4 pr-1 shadow-lg lg:bottom-6"
    >
      <p className="min-w-0 flex-1 text-sm font-bold leading-snug text-app-text">
        {t('installSearchHint')}
      </p>
      <button
        type="button"
        onClick={() => void onCta()}
        className="shrink-0 rounded-md bg-brand-blue px-3 py-2 text-sm font-bold text-white"
      >
        {getGuideKind() === 'prompt' ? t('installBannerCta') : t('installSearchHintCta')}
      </button>
      <button
        type="button"
        onClick={close}
        aria-label={t('close')}
        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md text-app-text-muted"
      >
        <X size={20} aria-hidden />
      </button>
    </aside>
  );
}
