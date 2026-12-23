import { useEffect, useState } from 'react';
import { useUpdateReady } from '@/shared/hooks/use-update-ready';
import { useSettings } from '@/shared/i18n/use-settings';
import { reloadNow } from '@/shared/lib/update-reload';
import { startUpdateChecks } from '@/shared/lib/sw-update-check';

/**
 * 「새 버전이 있어요 · 지금 새로고침」 안내 (2026-12-20).
 *
 * 새 판이 내려받아졌는데 화면은 아직 옛것일 때만 아래쪽에 뜬다. 누르면 바로 새로고침한다.
 * 안 눌러도 **다음 화면 이동 때 저절로 새로고침**되는 기존 동작(AppLayout)은 그대로다 —
 * 쓰던 글·사진이 지워지지 않게 하려는 2026-11-22 결정을 지킨다.
 * 「나중에」는 이번 방문 동안만 가린다. 새로고침이 안 되는 폰을 위해 앱을 완전히 닫고 여는 방법을 펼쳐 보여 준다.
 */
export function UpdateBanner() {
  const { t } = useSettings();
  const ready = useUpdateReady();
  const [hidden, setHidden] = useState(false);
  const [showHelp, setShowHelp] = useState(false);

  // 켜져 있는 동안 한 시간마다 새 판을 묻는다
  useEffect(() => startUpdateChecks(), []);

  if (!ready || hidden) return null;

  return (
    <aside
      role="status"
      aria-live="polite"
      aria-label={t('updateBannerTitle')}
      className="fixed inset-x-3 bottom-[96px] z-[60] mx-auto max-w-lg rounded-xl border border-brand-blue/20 bg-white p-3 shadow-lg lg:bottom-4"
    >
      <p className="text-sm font-bold text-app-text">{t('updateBannerTitle')}</p>
      <p className="mt-0.5 text-xs text-app-text-muted">{t('updateBannerBody')}</p>
      <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1">
        <button
          type="button"
          onClick={() => reloadNow()}
          className="whitespace-nowrap rounded-md bg-brand-blue px-3 py-2 text-sm font-bold text-white"
        >
          {t('updateBannerCta')}
        </button>
        <button
          type="button"
          onClick={() => setShowHelp((v) => !v)}
          aria-expanded={showHelp}
          className="whitespace-nowrap rounded-md px-2 py-2 text-xs text-app-text-muted underline"
        >
          {t('updateBannerHelp')}
        </button>
        <button
          type="button"
          onClick={() => setHidden(true)}
          className="ml-auto whitespace-nowrap rounded-md px-2 py-2 text-sm text-app-text-muted"
        >
          {t('updateBannerLater')}
        </button>
      </div>
      {showHelp && (
        <p className="mt-2 rounded-md bg-brand-soft p-2 text-xs text-app-text">
          {t('updateBannerSteps')}
        </p>
      )}
    </aside>
  );
}
