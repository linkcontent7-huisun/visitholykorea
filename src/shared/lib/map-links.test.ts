import { describe, expect, it } from 'vitest';
import { buildMapLinks, formatCoordinates, type Destination } from './map-links';

const HAEMI: Destination = { name: '해미순교성지', lat: 36.7137, lng: 126.5433 };

describe('buildMapLinks — 국내 실사용 순 뒤에 구글지도 (2026-11-12 구글을 되살렸다)', () => {
  it('휴대폰에서는 언어와 무관하게 카카오·티맵·네이버·구글 순서로 고정한다', () => {
    for (const platform of ['android', 'ios'] as const) {
      for (const preferKorean of [true, false]) {
        expect(buildMapLinks(HAEMI, preferKorean, platform).map((l) => l.provider)).toEqual([
          'kakao',
          'tmap',
          'naver',
          'google',
        ]);
      }
    }
  });

  it('데스크톱에서는 티맵을 뺀 세 개 — 티맵은 앱으로만 열려 누를 수 없는 단추가 된다 (2026-11-12)', () => {
    expect(buildMapLinks(HAEMI, true, 'other').map((l) => l.provider)).toEqual([
      'kakao',
      'naver',
      'google',
    ]);
    expect(buildMapLinks(HAEMI, false).map((l) => l.provider)).not.toContain('tmap');
  });

  it('애플 지도는 주지 않는다', () => {
    for (const platform of ['android', 'ios', 'other'] as const) {
      expect(buildMapLinks(HAEMI, true, platform).map((l) => l.provider)).not.toContain('apple');
    }
  });

  it('구글지도 이름은 한국어 화면에서 구글지도, 그 밖에서는 Google Maps', () => {
    expect(buildMapLinks(HAEMI, true).at(-1)?.label).toBe('구글지도');
    expect(buildMapLinks(HAEMI, false).at(-1)?.label).toBe('Google Maps');
  });
});

describe('링크 형식', () => {
  const links = buildMapLinks(HAEMI, false);
  const byProvider = Object.fromEntries(links.map((l) => [l.provider, l.url]));

  it('카카오맵은 이름을 URL 인코딩해 넣는다', () => {
    expect(byProvider.kakao).toContain('map.kakao.com/link/to/');
    expect(byProvider.kakao).toContain('%ED%95%B4%EB%AF%B8'); // 해미
    expect(byProvider.kakao).toContain('36.7137,126.5433');
  });

  it('데스크톱(앱 없음)에서 네이버는 웹 검색으로 보낸다', () => {
    expect(byProvider.naver).toContain('map.naver.com/p/search/');
  });

  it('구글지도는 공식 길찾기 주소에 좌표를 넣고 대중교통으로 연다', () => {
    expect(byProvider.google).toBe(
      `https://www.google.com/maps/dir/?api=1&destination=${HAEMI.lat},${HAEMI.lng}&travelmode=transit`,
    );
  });

  it('이름에 공백이 있어도 링크가 깨지지 않는다', () => {
    const withSpace = buildMapLinks({ ...HAEMI, name: '갈매못 순교성지' }, true);
    for (const link of withSpace) {
      expect(link.url).not.toContain(' ');
    }
  });
});

describe('휴대폰에서는 모든 앱을 좌표로 연다 (2026-10-13 — 이름 검색은 엉뚱한 곳이 나온다)', () => {
  it('안드로이드 네이버: 공식 스킴(nmap) 인텐트에 위도·경도·이름, 앱 없으면 웹 지도로', () => {
    const naver = buildMapLinks(HAEMI, true, 'android').find((l) => l.provider === 'naver')!;
    expect(naver.url).toMatch(/^intent:\/\/route\/public\?/);
    expect(naver.url).toContain(`dlat=${HAEMI.lat}&dlng=${HAEMI.lng}`);
    expect(naver.url).toContain('scheme=nmap');
    expect(naver.url).toContain('package=com.nhn.android.nmap');
    expect(naver.url).toContain(
      'S.browser_fallback_url=https%3A%2F%2Fmap.naver.com%2Fp%2Fsearch%2F',
    );
    expect(naver.url).toContain('appname=https%3A%2F%2Fvisitholykorea.com');
    expect(naver.appUrl).toBeUndefined();
  });

  it('iOS 네이버: href 는 웹 지도, appUrl 로 앱을 먼저 시도한다', () => {
    const naver = buildMapLinks(HAEMI, true, 'ios').find((l) => l.provider === 'naver')!;
    expect(naver.url).toContain('map.naver.com/p/search/');
    expect(naver.appUrl).toMatch(/^nmap:\/\/route\/public\?/);
    expect(naver.appUrl).toContain(`dlat=${HAEMI.lat}&dlng=${HAEMI.lng}`);
  });

  it('안드로이드 티맵: 실제 패키지(com.skt.tmap.ku) 인텐트, 앱이 없으면 Play 스토어로 (2026-11-12 패키지 이름 고침)', () => {
    const tmap = buildMapLinks(HAEMI, true, 'android').find((l) => l.provider === 'tmap')!;
    expect(tmap.url).toMatch(/^intent:\/\/route\?goalname=/);
    expect(tmap.url).toContain(`goalx=${HAEMI.lng}&goaly=${HAEMI.lat}`);
    expect(tmap.url).toContain('scheme=tmap');
    // 예전 값 com.skt.tmap 은 스토어에 없는 이름이라 앱이 있어도 열리지 않았다
    expect(tmap.url).toContain('package=com.skt.tmap.ku;');
    expect(tmap.url).toContain(
      'S.browser_fallback_url=https%3A%2F%2Fplay.google.com%2Fstore%2Fapps%2Fdetails%3Fid%3Dcom.skt.tmap.ku',
    );
    expect(tmap.appUrl).toBeUndefined();
  });

  it('iOS 티맵: 앱 스킴을 먼저 열고(appUrl), 앱이 없으면 App Store 의 티맵으로(url)', () => {
    const tmap = buildMapLinks(HAEMI, true, 'ios').find((l) => l.provider === 'tmap')!;
    expect(tmap.appUrl).toMatch(/^tmap:\/\/route\?goalname=/);
    expect(tmap.appUrl).toContain(`goalx=${HAEMI.lng}&goaly=${HAEMI.lat}`);
    expect(tmap.url).toBe('https://apps.apple.com/kr/app/id431589174');
  });

  it('구글지도는 플랫폼과 무관하게 같은 주소 — 앱이 있으면 앱, 없으면 웹', () => {
    const urls = (['android', 'ios', 'other'] as const).map(
      (p) => buildMapLinks(HAEMI, true, p).find((l) => l.provider === 'google')!.url,
    );
    expect(new Set(urls).size).toBe(1);
  });

  it('카카오맵은 플랫폼과 무관하게 같은 주소 — 하나로 웹·앱이 다 열린다', () => {
    const urls = (['android', 'ios', 'other'] as const).map(
      (p) => buildMapLinks(HAEMI, true, p).find((l) => l.provider === 'kakao')!.url,
    );
    expect(new Set(urls).size).toBe(1);
  });

  it('휴대폰 링크에도 공백·한글이 날것으로 남지 않는다', () => {
    for (const platform of ['android', 'ios'] as const) {
      for (const link of buildMapLinks({ ...HAEMI, name: '갈매못 순교성지' }, true, platform)) {
        expect(link.url).not.toContain(' ');
        expect(link.appUrl ?? '').not.toContain(' ');
      }
    }
  });
});

describe('formatCoordinates', () => {
  it('지도 앱에 붙여넣을 수 있는 형식으로 만든다', () => {
    expect(formatCoordinates(36.7137, 126.5433)).toBe('36.713700, 126.543300');
  });

  it('소수점이 긴 좌표도 6자리로 자른다', () => {
    expect(formatCoordinates(37.876777750874, 127.726904499621)).toBe('37.876778, 127.726904');
  });
});

describe('네이버지도 웹 — 같은 이름의 다른 곳 피하기 (점검 S2, 2026-11-22)', () => {
  it('주소가 있으면 이름 뒤에 시·군을 붙여 찾는다', () => {
    const links = buildMapLinks(
      {
        name: '천호성지',
        lat: 36.03,
        lng: 127.13,
        address: '전북특별자치도 완주군 비봉면 천호성지길 124',
      },
      true,
      'other',
    );
    const naver = links.find((l) => l.provider === 'naver')!;
    expect(decodeURIComponent(naver.url)).toContain('map.naver.com/p/search/천호성지 완주군');
  });
  it('주소가 없으면 지금처럼 이름으로', () => {
    const naver = buildMapLinks({ name: '천호성지', lat: 1, lng: 2 }, true, 'other').find(
      (l) => l.provider === 'naver',
    )!;
    expect(decodeURIComponent(naver.url)).toMatch(/search\/천호성지$/);
  });
});

describe('naverPlaceUrl — 둘러볼 곳·일정 장소의 설명 화면(사장님 2026-12-04)', () => {
  it('이름에 시·군·구를 붙여 네이버 지도 검색으로 연다(길찾기 아님)', async () => {
    const { naverPlaceUrl } = await import('./map-links');
    const url = naverPlaceUrl('솔뫼성지', '충청남도 당진시 우강면 솔뫼로 132');
    expect(url.startsWith('https://map.naver.com/p/search/')).toBe(true);
    expect(decodeURIComponent(url)).toContain('솔뫼성지 당진시');
    expect(url).not.toContain('route');
  });
  it('주소가 없으면 이름만', async () => {
    const { naverPlaceUrl } = await import('./map-links');
    expect(decodeURIComponent(naverPlaceUrl('명동성당'))).toBe(
      'https://map.naver.com/p/search/명동성당',
    );
  });
});
