// 🔒 2026-12-27 사장님 지시: 「홈 화면 추가」 코드는 사장님 허락 없이 고치지 않는다. 이유·지킴이 시험은 docs/40-knowledge/보호-목록.md
import { Check, Copy, ExternalLink, Smartphone } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useShortcutPointsHome } from '@/shared/hooks/use-shortcut-points-home';
import { useSettings } from '@/shared/i18n/use-settings';
import {
  subscribeInstallState,
  promptInstall,
  type InstallResult,
} from '@/shared/lib/install-prompt';
import {
  chromeIntentUrl,
  getGuideKind,
  guideSpec,
  installPageUrl,
  kakaoExternalUrl,
  type GuideKind,
} from '@/shared/lib/install-guide';
import { copyText } from '@/shared/lib/map-links';
import { InstallMenuIllustration } from './InstallMenuIllustration';
import { InstallSpotIllustration } from './InstallSpotIllustration';

/** 설치 가능 여부가 늦게 바뀌어도(beforeinstallprompt 가 나중에 옴) 다시 고른다 */
function useGuideKind(): GuideKind {
  const [kind, setKind] = useState<GuideKind>(() => getGuideKind());
  useEffect(() => {
    setKind(getGuideKind());
    return subscribeInstallState(() => setKind(getGuideKind()));
  }, []);
  return kind;
}

/**
 * 「홈 화면에 추가」 안내 본문 — 더보기 시트와 `/install` 화면이 같이 쓴다 (2026-12-26).
 *
 * - 크롬·삼성 인터넷이 설치 창을 주면: 큰 단추 하나(누르면 브라우저 설치 창)
 * - 못 주면: 지금 브라우저에서 단추가 **실제로 있는 자리**를 그림 + 번호 단계로
 * - 앱 안 브라우저(카카오톡·네이버 앱 등): 다른 브라우저로 여는 단추 + 손으로 하는 단계
 * 글자는 큼직하게(text-base 이상) — 어르신이 많이 쓰는 화면이다.
 */
export function InstallGuide({ compact = false }: { compact?: boolean }) {
  const { language, t } = useSettings();
  const kind = useGuideKind();
  // 안내가 떠 있는 동안 주소창을 첫 화면(/)으로 — 바로가기 아이콘이 홈을 열게(2026-12-27 사장님 질문)
  useShortcutPointsHome(language === 'ko' ? '비지트홀리코리아' : 'Visit Holy Korea');
  const [result, setResult] = useState<InstallResult | null>(null);
  const [copied, setCopied] = useState<boolean | null>(null);
  const userAgent = typeof navigator === 'undefined' ? '' : navigator.userAgent;
  const origin = typeof window === 'undefined' ? '' : window.location.origin;
  const target = installPageUrl(origin);

  if (kind === 'installed') {
    return (
      <p className="rounded-lg bg-app-bg px-4 py-3 text-base text-app-text" data-guide-kind={kind}>
        {t('installAlready')}
      </p>
    );
  }

  if (kind === 'prompt') {
    return (
      <div data-guide-kind={kind} className="flex flex-col gap-2">
        <button
          type="button"
          id="install-guide-prompt"
          onClick={() => void promptInstall().then(setResult)}
          className="flex w-full items-center justify-center gap-2 rounded-lg bg-brand-blue px-4 py-4 text-lg font-bold text-white"
        >
          <Smartphone size={22} aria-hidden />
          {t('installPromptButton')}
        </button>
        <p className="text-sm text-app-text-muted" role="status">
          {result === 'accepted'
            ? t('installDone')
            : result === 'dismissed'
              ? t('installDismissed')
              : t('installPromptSub')}
        </p>
        {!compact && (
          <p className="text-sm text-app-text-muted">{t('installNotePromptFallback')}</p>
        )}
      </div>
    );
  }

  const spec = guideSpec(kind, userAgent);
  if (!spec) return null;

  const openOutside = () => {
    if (spec.action === 'open-chrome') window.location.href = chromeIntentUrl(target);
    else if (spec.action === 'open-external') window.location.href = kakaoExternalUrl(target);
  };

  const hasOpenAction = spec.action === 'open-chrome' || spec.action === 'open-external';
  // 네이버 앱(안드로이드)은 자기 메뉴로 바로 추가할 수 있다(네이버 고객센터) — 손 단계를 먼저 보이고
  // 크롬으로 옮기는 단추는 아래 보조로 둔다. 카카오톡·다른 앱 안은 옮기는 것밖에 길이 없어 단추가 먼저다.
  const openOutsideFirst = hasOpenAction && kind !== 'android-naver';
  const openBlock = hasOpenAction ? (
    <div className="flex flex-col gap-1">
      <button
        type="button"
        id="install-guide-open"
        onClick={openOutside}
        className={`flex w-full items-center justify-center gap-2 rounded-lg px-4 py-3.5 text-base font-bold ${
          openOutsideFirst
            ? 'bg-brand-blue text-white'
            : 'border-2 border-brand-blue bg-white text-brand-blue'
        }`}
      >
        <ExternalLink size={20} aria-hidden />
        {spec.action === 'open-chrome'
          ? t('installOpenChrome')
          : kind === 'ios-kakao'
            ? t('installOpenSafari')
            : t('installOpenExternal')}
      </button>
      <p className="text-sm text-app-text-muted">
        {kind === 'android-naver' ? t('installOpenChromeSub') : t('installOpenFallback')}
      </p>
    </div>
  ) : null;

  return (
    <div data-guide-kind={kind} className="flex flex-col gap-3">
      {spec.introKey && (
        <p className="text-base leading-relaxed text-app-text">{t(spec.introKey)}</p>
      )}

      {openOutsideFirst && openBlock}

      {spec.action === 'copy-address' && (
        <div className="flex flex-col gap-1">
          <button
            type="button"
            id="install-guide-copy"
            onClick={() => void copyText(target).then(setCopied)}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-brand-blue px-4 py-3.5 text-base font-bold text-white"
          >
            {copied ? <Check size={20} aria-hidden /> : <Copy size={20} aria-hidden />}
            {copied ? t('copied') : t('installCopyAddress')}
          </button>
          {/* 복사가 막힌 앱도 있다 — 주소를 눈에 보이게 두어 꾹 눌러 복사할 수 있게 */}
          <p
            className="select-all break-all rounded-md bg-app-bg px-3 py-2 text-center text-sm text-app-text"
            role="status"
          >
            {copied === false ? `${t('copyFailed')} · ` : ''}
            {target}
          </p>
        </div>
      )}

      {spec.stepKeys.length > 0 && (
        <div className={spec.menuSheet ? 'flex flex-col gap-3' : 'flex items-start gap-3'}>
          {/* 그림이 두 장(누를 단추 → 올라온 메뉴)이면 나란히 위에, 한 장이면 단계 옆에 */}
          {spec.menuSheet ? (
            <div className="flex justify-center gap-3" data-testid="install-illustrations">
              {spec.spot && (
                <figure className="flex flex-col items-center gap-1">
                  <InstallSpotIllustration
                    at={spec.spot.at}
                    glyph={spec.spot.glyph}
                    toolbar={spec.spot.toolbar}
                    hereLabel={t('installSpotHere')}
                  />
                  <StepBadge n={1} />
                </figure>
              )}
              <figure className="flex flex-col items-center gap-1">
                <InstallMenuIllustration
                  hereLabel={t('installSpotHere')}
                  addLabel={t('installApp')}
                  bookmarkLabel={t('installMenuBookmark')}
                />
                <StepBadge n={2} />
              </figure>
            </div>
          ) : (
            spec.spot && (
              <InstallSpotIllustration
                at={spec.spot.at}
                glyph={spec.spot.glyph}
                toolbar={spec.spot.toolbar}
                hereLabel={t('installSpotHere')}
              />
            )
          )}
          <div className="min-w-0 flex-1">
            {!compact && (
              <p className="mb-1.5 text-sm font-bold text-app-text-muted">
                {t('installStepsTitle')}
              </p>
            )}
            <ol className="flex flex-col gap-2">
              {spec.stepKeys.map((key, i) => (
                <li key={key} className="flex gap-2 text-base leading-snug text-app-text">
                  <StepBadge n={i + 1} />
                  <span className="min-w-0">{t(key)}</span>
                </li>
              ))}
            </ol>
            {spec.noteKey && <p className="mt-2 text-sm text-app-text-muted">{t(spec.noteKey)}</p>}
          </div>
        </div>
      )}

      {!openOutsideFirst && openBlock}
    </div>
  );
}

function StepBadge({ n }: { n: number }) {
  return (
    <span
      className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand-blue text-sm font-bold text-white"
      aria-hidden
    >
      {n}
    </span>
  );
}
