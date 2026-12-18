import { describe, expect, it } from 'vitest';
import { parseRouteSources, parseRouteWaypoints } from './route-extras';

describe('순례길 출처·경유지 걸러내기', () => {
  it('http(s) 주소만 출처 링크로 받는다 — javascript: 는 버린다', () => {
    const out = parseRouteSources([
      {
        name: '수원교구',
        url: 'https://www.casuwon.or.kr/holyland/pilgrimage',
        checkedOn: '2026-12-19',
      },
      { name: '나쁜 링크', url: 'javascript:alert(1)' },
      { name: '', url: 'https://example.org' },
      { url: 'https://example.org' },
      '문자열',
    ]);
    expect(out).toHaveLength(1);
    expect(out[0]).toMatchObject({ name: '수원교구', checkedOn: '2026-12-19' });
  });

  it('배열이 아니면 빈 목록', () => {
    expect(parseRouteSources(null)).toEqual([]);
    expect(parseRouteSources({ a: 1 })).toEqual([]);
    expect(parseRouteWaypoints('x')).toEqual([]);
  });

  it('경유지는 이름이 있는 것만, 성지 id 는 선택', () => {
    const out = parseRouteWaypoints([
      { name: '초남이성지', siteId: 'abc' },
      { name: '서천교 순교터', note: '조윤호 성인 순교터' },
      { note: '이름 없음' },
    ]);
    expect(out.map((w) => w.name)).toEqual(['초남이성지', '서천교 순교터']);
    expect(out[0]?.siteId).toBe('abc');
    expect(out[1]?.siteId).toBeNull();
  });
});
