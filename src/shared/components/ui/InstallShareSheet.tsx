// 🔒 2026-12-27 사장님 지시: 「홈 화면 추가」 코드는 사장님 허락 없이 고치지 않는다. 이유·지킴이 시험은 docs/40-knowledge/보호-목록.md
import { Share2, X } from 'lucide-react';
import { useState } from 'react';
import { useModalFocus } from '@/shared/hooks/use-modal-focus';
import { useSettings } from '@/shared/i18n/use-settings';
import { INSTALL_PATH } from '@/shared/lib/install-guide';
import { shareApp, type ShareResult } from '@/shared/lib/share-app';
import { InstallGuide } from './InstallGuide';

/**
 * 「홈화면 추가」 시트 — 브라우저별 설치 안내 + 그 안내를 카톡·문자로 보내기.
 *
 * 예전엔 설정 화면 「지원 및 정보」 안에 묻혀 있던 항목이다. 사장님 요청(2026-09-13)으로
 * 하단 탭 넷째 자리로 꺼냈고, 「전체」 화면의 서비스 목록에서도 같은 시트를 연다.
 * 시트와 어두운 배경은 우리 하단 탭(z-50)까지 **덮는다** (2026-12-26 사장님 폰 지적).
 * 전에는 하단 탭 위에 붙어 탭이 그대로 보였는데, 네이버 앱에서는 우리 「더보기」(≡) 바로 아래에
 * 네이버 막대의 ═ 가 있어 안내의 «오른쪽 아래 ≡» 를 우리 단추로 알고 눌렀다 → 시트가 닫히고 메뉴로 돌아감.
 * 이제 화면 안에는 시트만 있고, 그 아래 보이는 막대는 브라우저 자기 것뿐이다.
 * 아래 여백에 세이프에어리어를 더해 홈 인디케이터에 글자가 가리지 않게 한다(2026-09-19 실측 교훈).
 */
export function InstallShareSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t } = useSettings();
  const [shareResult, setShareResult] = useState<ShareResult | null>(null);
  // Esc·포커스 가두기·되돌리기(2026-09-20 접근성 감사). 배경 단추도 이 상자 안에 있어야 inert 에 안 막힌다.
  const dialogRef = useModalFocus<HTMLDivElement>(open, onClose);

  if (!open) return null;

  const shareHint =
    shareResult === 'copied'
      ? t('copied')
      : shareResult === 'error'
        ? t('copyFailed')
        : t('installShareGuideSub');

  return (
    <div ref={dialogRef}>
      {/* 뒤를 눌러도 닫히게 — 시트 밖을 누르는 습관을 존중한다 */}
      <button
        type="button"
        className="fixed inset-0 z-[60] bg-black/30"
        aria-label={t('close')}
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-label={t('installTab')}
        className="fixed bottom-0 left-1/2 z-[61] max-h-[calc(100dvh-1rem)] w-full max-w-lg -translate-x-1/2 overflow-y-auto rounded-t-lg border-t border-app-border bg-white px-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] pt-4 lg:bottom-4 lg:max-h-[calc(100dvh-2rem)] lg:rounded-lg lg:border lg:pb-5"
        id="install-share-sheet"
      >
        <div className="mb-3 flex items-center justify-between">
          <p className="text-lg font-bold text-app-text">{t('installApp')}</p>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('close')}
            data-autofocus
            className="flex h-11 w-11 items-center justify-center rounded-lg text-app-text-muted transition-colors hover:bg-app-bg"
          >
            <X size={22} aria-hidden />
          </button>
        </div>
        {/* 브라우저마다 단추 자리가 달라 안내를 나눈다(2026-12-26 — 네이버 앱에는 ⋮ 가 없다는 사장님 지적) */}
        <InstallGuide />
        <button
          type="button"
          onClick={() =>
            void shareApp({ path: INSTALL_PATH, text: t('installShareText') }).then(setShareResult)
          }
          className="mt-4 flex w-full items-center gap-4 rounded-lg border border-app-border bg-app-bg px-4 py-3.5 text-left transition-colors hover:border-brand-blue"
          id="install-share-share"
        >
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-white text-brand-blue">
            <Share2 size={22} aria-hidden />
          </span>
          <span className="min-w-0">
            <span className="block text-base font-bold text-app-text">
              {t('installShareGuide')}
            </span>
            <span className="mt-0.5 block text-sm leading-snug text-app-text-muted">
              {shareHint}
            </span>
          </span>
        </button>
      </div>
    </div>
  );
}
