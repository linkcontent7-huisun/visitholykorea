import { describe, expect, it } from 'vitest';
import { packCard, unpackCard } from './name';

describe('성탄 카드 짧은 링크 코드', () => {
  it('packCard 로 담은 이름·기도를 unpackCard 가 그대로 푼다', () => {
    const { name, prayer } = unpackCard(
      packCard('노희선', '우리 가족이 건강하게 한 해를 마치게 해 주세요'),
    );
    expect(name).toBe('노희선');
    expect(prayer).toBe('우리 가족이 건강하게 한 해를 마치게 해 주세요');
  });
  it('깨진 코드는 빈 값', () => {
    expect(unpackCard('!!!')).toEqual({ name: '', prayer: '' });
  });
});

describe('기도 글자 수', () => {
  it('성탄은 80자, 새해 인사카드는 150자까지 남긴다', async () => {
    const { cleanPrayer, NEW_YEAR_PRAYER_MAX, PRAYER_MAX } = await import('./name');
    const long = '평'.repeat(200);
    expect(cleanPrayer(long)).toHaveLength(PRAYER_MAX);
    expect(cleanPrayer(long, NEW_YEAR_PRAYER_MAX)).toHaveLength(150);
  });
});
