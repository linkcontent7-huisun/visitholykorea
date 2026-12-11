import { describe, expect, it } from 'vitest';
import { localizeDirectoryDetails, pickDirectoryTranslation } from './directory-translation';

const KO = {
  description: '1898년 세워진 본당',
  massTimes: '주일 10:00 / 평일 06:30',
  patron: '성 김대건 안드레아',
  foundedOn: '1898-05-29',
  homepage: null,
};

describe('pickDirectoryTranslation — 칸마다 요청 언어 → 영어 순', () => {
  it('스페인어 칸이 비면 영어 칸을 쓴다', () => {
    const tr = pickDirectoryTranslation(
      [
        { language: 'en', description: 'Parish', mass_times: 'Sun 10:00', patron: 'St Andrew Kim' },
        { language: 'es', description: 'Parroquia', mass_times: null, patron: '  ' },
      ],
      ['es', 'en'],
    );
    expect(tr).toEqual({
      description: 'Parroquia',
      massTimes: 'Sun 10:00',
      patron: 'St Andrew Kim',
    });
  });
  it('행이 없으면 null', () => {
    expect(pickDirectoryTranslation([], ['fr', 'en'])).toBeNull();
  });
});

describe('localizeDirectoryDetails — 없으면 한국어로 떨어진다', () => {
  it('번역이 없으면 원문 그대로', () => {
    expect(localizeDirectoryDetails(KO, null)).toBe(KO);
  });
  it('있는 칸만 바꾸고, 원문에 없는 칸은 만들지 않는다', () => {
    const out = localizeDirectoryDetails(
      { ...KO, patron: null },
      { description: 'Parroquia fundada en 1898', massTimes: null, patron: 'San Andrés' },
    );
    expect(out.description).toBe('Parroquia fundada en 1898');
    expect(out.massTimes).toBe(KO.massTimes);
    expect(out.patron).toBeNull();
    expect(out.foundedOn).toBe(KO.foundedOn);
  });
});
