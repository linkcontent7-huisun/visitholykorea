import type { Language } from '@/shared/i18n/dictionary';

/**
 * 가입하면 되는 것 — 지금 실제로 되는 기능만 적는다(즐겨찾기·방문 기록·순례 여권 도장).
 * 공용 사전(dictionary.ts)은 다른 일꾼과 겹치지 않게 두고, 가입 화면 전용 문구는 여기에 둔다.
 */
export const SIGNUP_BENEFITS: Record<Language, readonly [string, string, string]> = {
  ko: [
    '마음에 둔 성지를 즐겨찾기에 모아요',
    '다녀온 성지를 기록으로 남겨요',
    '순례 여권에 도장을 찍어요',
  ],
  en: [
    'Save the holy sites you want to visit',
    'Keep a record of the sites you have been to',
    'Collect stamps in your pilgrim passport',
  ],
  es: [
    'Guarda los santuarios que quieres visitar',
    'Registra los santuarios que ya visitaste',
    'Reúne sellos en tu pasaporte de peregrino',
  ],
  fr: [
    'Enregistrez les sanctuaires que vous souhaitez visiter',
    'Gardez une trace des sanctuaires visités',
    'Collectez des tampons dans votre passeport de pèlerin',
  ],
  pt: [
    'Guarde os santuários que quer visitar',
    'Registre os santuários que já visitou',
    'Colecione carimbos no seu passaporte de peregrino',
  ],
  it: [
    'Salva i santuari che vuoi visitare',
    'Tieni traccia dei santuari visitati',
    'Raccogli i timbri nel tuo passaporto del pellegrino',
  ],
};
