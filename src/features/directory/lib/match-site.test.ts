import { describe, expect, it } from 'vitest';
import { findMatchingSite, nameCore } from './match-site';

const sites = [
  {
    id: 's-daeheung',
    name: '천주교 대흥동 교회 (대흥동 성당)',
    coordinates: { lat: 36.32657, lng: 127.42647 },
  },
  { id: 's-봉수산', name: '대흥 봉수산 순교 성지', coordinates: { lat: 36.62, lng: 126.79 } },
  { id: 's-nocoord', name: '좌표 없는 성지', coordinates: null },
];

describe('주소록 항목 ↔ 성지 같은 곳 찾기', () => {
  it('이름 알맹이가 겹치고 250 m 안이면 같은 성당으로 이어 준다(대흥동성당)', () => {
    const entry = { name: '주교좌 대흥동', lat: 36.3265741, lng: 127.4264716 };
    expect(findMatchingSite(entry, sites)?.id).toBe('s-daeheung');
  });

  it('이름이 비슷해도 멀면(서울 마포 대흥동) 잇지 않는다', () => {
    const entry = { name: '대흥동', lat: 37.5440433, lng: 126.9406666 };
    expect(findMatchingSite(entry, sites)).toBeNull();
  });

  it('가까워도 이름이 다르면 잇지 않는다', () => {
    const entry = { name: '선화동', lat: 36.32657, lng: 127.42647 };
    expect(findMatchingSite(entry, sites)).toBeNull();
  });

  it('좌표가 없는 항목은 잇지 않는다', () => {
    expect(findMatchingSite({ name: '대흥동', lat: null, lng: null }, sites)).toBeNull();
  });

  it('이름의 꼬리표를 떼고 알맹이만 비교한다', () => {
    expect(nameCore('천주교 대흥동 교회 (대흥동 성당)')).toBe('대흥동');
    expect(nameCore('주교좌 대흥동')).toBe('대흥동');
  });
});
