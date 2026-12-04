import type { Language } from '@/shared/i18n/dictionary';

/**
 * 사진 모음의 장소 이름 목록 (사장님 2026-12-04: 「성당 입구, 작은 경당 등 사진 밑에 장소」).
 * 관리자 화면에서 고르면 6개 언어로 나온다. 목록에 없으면 직접 쓴 한국어 이름을 그대로 보인다.
 */
export const PHOTO_PLACES = {
  entrance: {
    ko: '성당 입구',
    en: 'Church entrance',
    es: 'Entrada de la iglesia',
    fr: "Entrée de l'église",
    pt: 'Entrada da igreja',
    it: 'Ingresso della chiesa',
  },
  exterior: {
    ko: '성당 외관',
    en: 'Church exterior',
    es: 'Exterior de la iglesia',
    fr: "Extérieur de l'église",
    pt: 'Exterior da igreja',
    it: 'Esterno della chiesa',
  },
  interior: {
    ko: '성당 내부',
    en: 'Church interior',
    es: 'Interior de la iglesia',
    fr: "Intérieur de l'église",
    pt: 'Interior da igreja',
    it: 'Interno della chiesa',
  },
  altar: { ko: '제대', en: 'Altar', es: 'Altar', fr: 'Autel', pt: 'Altar', it: 'Altare' },
  chapel: { ko: '경당', en: 'Chapel', es: 'Capilla', fr: 'Chapelle', pt: 'Capela', it: 'Cappella' },
  mary: {
    ko: '성모상',
    en: 'Statue of Our Lady',
    es: 'Imagen de la Virgen',
    fr: 'Statue de la Vierge',
    pt: 'Imagem de Nossa Senhora',
    it: 'Statua della Madonna',
  },
  stations: {
    ko: '십자가의 길',
    en: 'Way of the Cross',
    es: 'Vía Crucis',
    fr: 'Chemin de croix',
    pt: 'Via-Sacra',
    it: 'Via Crucis',
  },
  birthplace: {
    ko: '생가',
    en: 'Birthplace',
    es: 'Casa natal',
    fr: 'Maison natale',
    pt: 'Casa natal',
    it: 'Casa natale',
  },
  museum: {
    ko: '기념관·전시관',
    en: 'Memorial hall',
    es: 'Museo conmemorativo',
    fr: 'Musée mémorial',
    pt: 'Memorial',
    it: 'Museo commemorativo',
  },
  cemetery: {
    ko: '묘역',
    en: 'Burial grounds',
    es: 'Sepulturas',
    fr: 'Tombes',
    pt: 'Sepulturas',
    it: 'Tombe',
  },
  garden: {
    ko: '정원·산책로',
    en: 'Garden and paths',
    es: 'Jardín y senderos',
    fr: 'Jardin et allées',
    pt: 'Jardim e trilhas',
    it: 'Giardino e sentieri',
  },
} as const satisfies Record<string, Record<Language, string>>;

export type PhotoPlaceKey = keyof typeof PHOTO_PLACES;

export const isPhotoPlaceKey = (v: unknown): v is PhotoPlaceKey =>
  typeof v === 'string' && Object.prototype.hasOwnProperty.call(PHOTO_PLACES, v);

/** 사진 밑에 보일 장소 이름. 고른 것 → 직접 쓴 것 → 없음 */
export function photoPlaceText(
  placeKey: string | null | undefined,
  placeLabel: string | null | undefined,
  language: Language,
): string | null {
  if (isPhotoPlaceKey(placeKey)) return PHOTO_PLACES[placeKey][language];
  const own = placeLabel?.trim();
  return own ? own : null;
}
