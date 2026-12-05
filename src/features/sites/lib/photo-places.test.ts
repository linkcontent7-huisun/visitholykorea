import { describe, expect, it } from 'vitest';
import { PHOTO_PLACES, photoPlaceText } from './photo-places';
import { LANGUAGES } from '@/shared/i18n/dictionary';

describe('photoPlaceText', () => {
  it('고른 장소는 언어대로', () => {
    expect(photoPlaceText('entrance', null, 'ko')).toBe('성당 입구');
    expect(photoPlaceText('chapel', '무시됨', 'en')).toBe('Chapel');
  });
  it('목록에 없으면 직접 쓴 이름, 둘 다 없으면 null', () => {
    expect(photoPlaceText(null, '  김대건 신부 동상 ', 'fr')).toBe('김대건 신부 동상');
    expect(photoPlaceText('없는키', '', 'ko')).toBeNull();
    expect(photoPlaceText(undefined, undefined, 'ko')).toBeNull();
  });
  it('모든 장소가 6개 언어를 다 가진다', () => {
    for (const labels of Object.values(PHOTO_PLACES)) {
      for (const lang of LANGUAGES) expect(labels[lang].length).toBeGreaterThan(0);
    }
  });
});
