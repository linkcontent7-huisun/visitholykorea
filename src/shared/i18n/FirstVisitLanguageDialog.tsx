import { Check, Globe } from 'lucide-react';
import { createPortal } from 'react-dom';
import { useModalFocus } from '@/shared/hooks/use-modal-focus';
import { isSharedEntrySession } from '@/shared/lib/shared-entry';
import { ENABLED_LANGUAGES, LANGUAGE_LABEL } from './dictionary';
import { useSettings } from './use-settings';

/**
 * 첫 방문 언어 고르기 창 (사장님 2026-12-11 «처음 방문 때 언어 고르는 창»).
 *
 * - 저장된 언어가 없을 때 **한 번만** 뜬다. 고르면(또는 ESC 로 닫으면) 저장되어 다시 안 뜬다.
 * - 고르기 전이라 제목은 브라우저 언어로 쓰고, 그 언어 단추를 미리 강조해 초점을 둔다.
 * - 단추 이름은 각 언어 자기 이름(한국어·English·Español…) — 못 읽는 언어로 쓰면 고를 수 없다.
 * - 검색 로봇·사전 렌더에는 뜨지 않는다(`needsLanguageChoice` 가 false — SettingsProvider).
 * - ESC: 고르지 않고 닫으면 지금 언어(브라우저 언어)를 그대로 쓴다.
 */
export function FirstVisitLanguageDialog() {
  const { language, setLanguage, needsLanguageChoice, dismissLanguageChoice, t } = useSettings();
  const ref = useModalFocus<HTMLDivElement>(needsLanguageChoice, dismissLanguageChoice);

  if (!needsLanguageChoice || typeof document === 'undefined') return null;
  // 성탄 카드 선물 링크(/g/코드·/c/코드·/christmas)로 들어온 사람에게는 묻지 않는다 — 한글로 쓴 카드라 곧바로 보여 준다(2026-12-24 사장님)
  // 새해 카드(/ny/코드·/newyear)도 같다 — 받는 사람 기기 언어로 바로 보여 준다(2026-12-27)
  if (/^\/(?:g|c|ny)\/|^\/(?:christmas|newyear)(?:\/|$)/.test(window.location.pathname))
    return null;
  // 세례명 카드·퀴즈 카드 등 공유 링크로 들어온 탭에도 묻지 않는다(2026-12-25) — 언어는 링크의 lang·브라우저 언어로 정해지고, 바꾸는 단추는 그대로
  if (isSharedEntrySession()) return null;

  return createPortal(
    <div
      ref={ref}
      role="dialog"
      aria-modal="true"
      aria-labelledby="first-language-title"
      aria-describedby="first-language-sub"
      id="first-language-dialog"
      className="fixed inset-0 z-[100] flex items-end justify-center sm:items-center"
    >
      {/* 배경을 눌러도 닫지 않는다 — 실수로 닫혀 엉뚱한 언어로 시작하지 않게. 닫기는 ESC 또는 고르기 */}
      <div className="absolute inset-0 bg-black/55" aria-hidden />
      <div className="relative w-full max-w-md rounded-t-2xl bg-white px-5 pb-8 pt-6 shadow-2xl sm:rounded-2xl">
        <div className="mb-5 flex items-start gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand-soft text-brand-blue">
            <Globe size={24} aria-hidden />
          </span>
          <div>
            <h2
              id="first-language-title"
              className="font-display text-[1.375rem] leading-tight text-app-text"
            >
              {t('languageWelcomeTitle')}
            </h2>
            <p id="first-language-sub" className="mt-1 text-sm text-app-text-muted">
              {t('languageWelcomeSub')}
            </p>
          </div>
        </div>

        <ul className="grid grid-cols-2 gap-3">
          {ENABLED_LANGUAGES.map((lang) => {
            const suggested = lang === language;
            return (
              <li key={lang}>
                <button
                  type="button"
                  lang={lang}
                  data-autofocus={suggested ? '' : undefined}
                  aria-current={suggested ? 'true' : undefined}
                  onClick={() => setLanguage(lang)}
                  className={`flex min-h-16 w-full flex-col items-center justify-center rounded-xl border-2 px-2 py-2 text-lg font-bold transition-colors ${
                    suggested
                      ? 'border-brand-blue bg-brand-soft text-brand-blue'
                      : 'border-app-border bg-white text-app-text hover:bg-app-bg'
                  }`}
                >
                  <span className="flex items-center gap-1">
                    {suggested && <Check size={18} aria-hidden />}
                    {LANGUAGE_LABEL[lang]}
                  </span>
                  {suggested && (
                    <span className="text-xs font-medium">{t('languageWelcomeSuggested')}</span>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </div>,
    document.body,
  );
}
