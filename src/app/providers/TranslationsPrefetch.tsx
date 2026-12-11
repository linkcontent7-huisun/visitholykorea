import { useQuery } from '@tanstack/react-query';
import { useSettings } from '@/shared/i18n/use-settings';
import { routeListTranslationsQuery } from '@/features/routes/hooks/use-pilgrimage-routes';
import { siteNameTranslationsQuery } from '@/features/sites/hooks/use-sites';

/**
 * 앱이 켜지자마자 지금 언어의 성지 이름 번역을 받아 둔다 — 홈·검색 화면 조각을 받는 동안
 * 이미 번역이 와 있게(외국어 화면에 한국어 이름이 잠깐 보이던 것, QA #3 2026-12-11).
 * 한국어 화면에서는 아무것도 받지 않는다.
 */
export function TranslationsPrefetch() {
  const { language } = useSettings();
  useQuery(siteNameTranslationsQuery(language));
  // 홈에 함께 뜨는 순례 코스 카드도 같은 까닭으로 미리 받는다
  useQuery(routeListTranslationsQuery(language));
  return null;
}
