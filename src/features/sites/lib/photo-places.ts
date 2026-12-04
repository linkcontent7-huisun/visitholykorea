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
  // ↓ 2026-12-05 공개 사진 정리 때 늘림 — 성당이 아닌 곳(감영·기념관)과 자주 나오는 장면
  gate: { ko: '입구', en: 'Entrance', es: 'Entrada', fr: 'Entrée', pt: 'Entrada', it: 'Ingresso' },
  building: {
    ko: '건물',
    en: 'Building',
    es: 'Edificio',
    fr: 'Bâtiment',
    pt: 'Edifício',
    it: 'Edificio',
  },
  panorama: {
    ko: '전경',
    en: 'Overall view',
    es: 'Vista general',
    fr: "Vue d'ensemble",
    pt: 'Vista geral',
    it: 'Veduta generale',
  },
  approach: {
    ko: '오르는 길',
    en: 'Approach',
    es: 'Camino de acceso',
    fr: "Chemin d'accès",
    pt: 'Caminho de acesso',
    it: "Via d'accesso",
  },
  side: {
    ko: '옆모습',
    en: 'Side view',
    es: 'Vista lateral',
    fr: 'Vue latérale',
    pt: 'Vista lateral',
    it: 'Vista laterale',
  },
  rear: {
    ko: '뒷모습',
    en: 'Rear view',
    es: 'Vista posterior',
    fr: 'Vue arrière',
    pt: 'Vista traseira',
    it: 'Vista posteriore',
  },
  tower: {
    ko: '종탑',
    en: 'Bell tower',
    es: 'Campanario',
    fr: 'Clocher',
    pt: 'Torre sineira',
    it: 'Campanile',
  },
  night: {
    ko: '밤 풍경',
    en: 'At night',
    es: 'De noche',
    fr: 'La nuit',
    pt: 'À noite',
    it: 'Di notte',
  },
  window: {
    ko: '스테인드글라스',
    en: 'Stained glass',
    es: 'Vitral',
    fr: 'Vitrail',
    pt: 'Vitral',
    it: 'Vetrata',
  },
  detail: { ko: '세부', en: 'Detail', es: 'Detalle', fr: 'Détail', pt: 'Detalhe', it: 'Dettaglio' },
  organ: {
    ko: '파이프 오르간',
    en: 'Pipe organ',
    es: 'Órgano de tubos',
    fr: 'Orgue à tuyaux',
    pt: 'Órgão de tubos',
    it: 'Organo a canne',
  },
  statue: { ko: '성상', en: 'Statue', es: 'Estatua', fr: 'Statue', pt: 'Estátua', it: 'Statua' },
  cross: {
    ko: '십자가',
    en: 'Crucifix',
    es: 'Crucifijo',
    fr: 'Crucifix',
    pt: 'Crucifixo',
    it: 'Crocifisso',
  },
  monument: {
    ko: '기념비',
    en: 'Monument',
    es: 'Monumento',
    fr: 'Monument',
    pt: 'Monumento',
    it: 'Monumento',
  },
  plaza: {
    ko: '야외 광장',
    en: 'Open-air plaza',
    es: 'Plaza al aire libre',
    fr: 'Esplanade',
    pt: 'Praça ao ar livre',
    it: "Piazza all'aperto",
  },
  martyrs: {
    ko: '순교자들',
    en: 'The martyrs',
    es: 'Los mártires',
    fr: 'Les martyrs',
    pt: 'Os mártires',
    it: 'I martiri',
  },
  relics: {
    ko: '유물',
    en: 'Relics and artifacts',
    es: 'Reliquias y objetos',
    fr: 'Reliques et objets',
    pt: 'Relíquias e objetos',
    it: 'Reliquie e oggetti',
  },
  oldhouse: {
    ko: '옛집',
    en: 'Historic house',
    es: 'Casa histórica',
    fr: 'Maison historique',
    pt: 'Casa histórica',
    it: 'Casa storica',
  },
  rectory: {
    ko: '사제관',
    en: 'Rectory',
    es: 'Casa parroquial',
    fr: 'Presbytère',
    pt: 'Casa paroquial',
    it: 'Canonica',
  },
  retreat: {
    ko: '피정의 집',
    en: 'Retreat house',
    es: 'Casa de retiros',
    fr: 'Maison de retraite spirituelle',
    pt: 'Casa de retiros',
    it: 'Casa di esercizi spirituali',
  },
  pavilion: {
    ko: '정자',
    en: 'Pavilion',
    es: 'Pabellón',
    fr: 'Pavillon',
    pt: 'Pavilhão',
    it: 'Padiglione',
  },
  old: {
    ko: '옛 모습',
    en: 'In the past',
    es: 'En el pasado',
    fr: 'Autrefois',
    pt: 'No passado',
    it: 'Un tempo',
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
