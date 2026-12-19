import { ENABLED_LANGUAGES, isLanguage, type Language } from './dictionary';

/**
 * 첫 화면 언어를 정한다 (재기획 2026-09-14 §7).
 *   1. 저장된 선택이 있고 지금 노출하는 언어면 그대로
 *   2. 저장된 선택이 노출 목록 밖이면 영어 (언어를 잠시 내렸을 때를 위한 안전장치)
 *   3. 처음 온 사람은 브라우저 언어가 노출 목록에 있으면 그 언어, 없으면 영어
 *      (2026-09-20 6개 국어를 켜면서 — 스페인어 브라우저는 스페인어로 시작한다)
 * 가입 국가·IP 로 언어를 강제하지 않는다. 언제든 바꿀 수 있다(LanguagePicker).
 */
/**
 * 사람이 아니라 기계가 연 화면인가 — 검색 로봇·링크 미리보기·사전 렌더 도구.
 * 이들에게 첫 방문 언어 창을 띄우면 본문이 가려진 채로 색인·미리보기가 만들어진다.
 */
const AUTOMATED_UA =
  /bot|crawl|spider|slurp|lighthouse|headlesschrome|prerender|facebookexternalhit|embedly|whatsapp|kakaotalk-scrap|yeti|daumoa|preview/i;

export function isAutomatedVisitor(userAgent: string): boolean {
  return AUTOMATED_UA.test(userAgent);
}

export function resolveInitialLanguage(
  stored: string | null,
  browserLanguages: readonly string[],
  automated = false,
): Language {
  if (isLanguage(stored)) {
    return ENABLED_LANGUAGES.includes(stored) ? stored : 'en';
  }
  // 검색 로봇은 미국 IP·언어 헤더 없이 와서 영어로 색인됐다(2026-12-19 검색 노출 점검). 저장된 선택이 없을 때만 한국어로 시작한다.
  if (automated) return 'ko';
  const first = browserLanguages.find(Boolean)?.toLowerCase() ?? '';
  return ENABLED_LANGUAGES.find((lang) => first.startsWith(lang)) ?? 'en';
}

/**
 * 주소의 ?lang= 로 온 첫 언어 — 3D 가상 순례(한국어 화면)에서 메인으로 넘어올 때 언어를 이어 준다.
 * 이 기기에 저장된 선택이 없을 때만 쓴다(이미 고른 사람의 선택을 덮지 않는다).
 */
export function languageFromSearch(search: string): Language | null {
  const value = new URLSearchParams(search).get('lang');
  return isLanguage(value) && ENABLED_LANGUAGES.includes(value) ? value : null;
}
