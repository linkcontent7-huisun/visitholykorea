/** 새해 카드 미리보기 글의 언어(보낸 사람 언어). 모르는 값이면 한국어. */
export const CARD_LANGS = ['ko', 'en', 'es', 'fr', 'pt', 'it'] as const;
export type CardLang = (typeof CARD_LANGS)[number];
export function langOf(raw: string | null): CardLang {
  return (CARD_LANGS as readonly string[]).includes(raw ?? '') ? (raw as CardLang) : 'ko';
}
