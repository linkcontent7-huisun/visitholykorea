import { districtOfAddress } from './regions';
/**
 * 지도 앱 길찾기 링크.
 *
 * 🔴 예전엔 구글·애플 지도도 함께 줬다(외국인 여행자용, 2026-09-07~08) — 국내 사용자에게는
 * 안 쓰인다는 사장님 지적(2026-09-19)으로 전부 뺐다. 이미 「주변 본당」 카드는 2026-09-17에
 * 같은 이유로 구글·애플을 뺀 전례가 있었는데(`PARISH_MAP_PROVIDERS`, 이제 삭제), 이번엔
 * 성지 상세의 길찾기 버튼을 포함해 코드 전체에서 뺐다 — 카카오맵·티맵·네이버지도만 남는다.
 * 외국인 방문자에게 필요한 대안(구글·애플)이 다시 필요해지면 이 파일을 참고해 되살릴 것.
 *
 * **2026-11-12 — 구글지도를 되살렸다(사장님 결정).** 2027 서울 세계청년대회로 오는 외국인
 * 순례자는 자기 나라에서 쓰던 구글지도가 가장 익숙하다. 카카오맵·티맵·네이버지도는
 * 그대로 두고 구글지도를 네 번째로 붙였다. 애플 지도는 되살리지 않았다.
 *
 * 그리고 가장 중요한 것은 지도가 아니라 **한국어 주소 그 자체**다.
 * 택시 기사에게 화면을 보여주는 것이 외국인에게는 가장 확실한 길찾기다.
 *
 * **한국어 화면 순서(2026-09-08, 실기기 테스트 피드백)** — 한국 사용자가
 * 실제로 쓰는 순서(카카오맵 → 티맵 → 네이버지도).
 *
 * **2026-10-13 — 세 앱 모두 좌표로 보낸다(사장님: "잘못된 곳으로 안내하면 안 된다").**
 * 네이버지도를 이름 검색으로 보내던 것이 문제였다 — 「전라 감영」「석전」처럼 흔한
 * 이름은 엉뚱한 곳이 먼저 나온다. 휴대폰에서는 네이버 공식 앱 스킴(`nmap://route/…`,
 * 위도·경도·이름)으로 열고, 안드로이드는 인텐트 URL 이라 앱이 없으면 웹 지도로
 * 넘어간다. 티맵도 안드로이드에서는 인텐트 URL 로 바꿔 앱이 없으면 설치 화면이 뜬다
 * (전에는 아무 반응이 없었다). 데스크톱은 앱 스킴이 없으므로 웹 검색을 그대로 둔다.
 *
 * **2026-11-12 — 티맵 연결을 고쳤다.** 패키지 이름 오류로 안드로이드에서 열리지 않던 것을 바로잡고,
 * iOS 는 앱이 없으면 App Store 로, 데스크톱은 단추를 내지 않게 했다(`tmapLink` 참고).
 */

export type MapProvider = 'kakao' | 'tmap' | 'naver' | 'google';

export interface MapLink {
  provider: MapProvider;
  label: string;
  /** `<a href>` 에 넣을 주소. 안드로이드 인텐트·티맵 스킴·웹 주소 중 하나다. */
  url: string;
  /**
   * iOS 전용: 먼저 이 앱 스킴을 열어 보고, 앱이 없어 화면이 그대로면 `url`(웹)로 간다.
   * iOS 사파리는 설치 안 된 스킴을 `href` 로 열면 "주소가 잘못됐다"는 경고를 띄우므로
   * 호출부가 클릭 핸들러에서 타이머로 분기한다(네이버 공식 가이드 방식).
   */
  appUrl?: string;
  /** 이 앱이 한국에서 무엇을 잘하고 못하는지 */
  noteKey: 'kakaoNote' | 'tmapNote' | 'naverNote' | 'googleNote';
}

export interface Destination {
  name: string;
  lat: number;
  lng: number;
  /** 주소(있으면). 네이버지도 웹은 좌표를 받는 공개된 주소 꼴이 없어 이름으로 찾는데, 같은 이름의 다른 곳이
   *  먼저 나왔다(「천호성지」 — 점검 S2, 2026-11-22). 시·군·구를 이름 뒤에 붙여 찾는다 */
  address?: string | null;
}

export type Platform = 'android' | 'ios' | 'other';

/** 앱 스킴을 어떻게 열지 정하려고만 쓴다. 서버·테스트(navigator 없음)에서는 'other'. */
export function detectPlatform(): Platform {
  if (typeof navigator === 'undefined') return 'other';
  const ua = navigator.userAgent;
  if (/android/i.test(ua)) return 'android';
  if (/iPhone|iPad|iPod/i.test(ua)) return 'ios';
  return 'other';
}

/** 네이버 공식 스킴은 호출한 웹 주소를 appname 으로 요구한다. */
const APP_NAME = 'https://visitholykorea.com';

/** 카카오맵 — 한국에서 가장 정확한 길찾기. 이 주소 하나로 웹·앱 모두 열린다. */
function kakaoUrl({ name, lat, lng }: Destination): string {
  return `https://map.kakao.com/link/to/${encodeURIComponent(name)},${lat},${lng}`;
}

/** 티맵 앱의 스토어 주소 — 2026-11-12 에 두 스토어에서 「티맵」 앱임을 확인했다. */
const TMAP_ANDROID_PACKAGE = 'com.skt.tmap.ku';
const TMAP_PLAY_STORE = `https://play.google.com/store/apps/details?id=${TMAP_ANDROID_PACKAGE}`;
const TMAP_APP_STORE = 'https://apps.apple.com/kr/app/id431589174';

/**
 * 티맵 — 한국 운전자가 가장 많이 쓰는 내비게이션. SK텔레콤이 공개한 딥링크 스킴만
 * 있고 웹 대체 주소가 없다. 그래서 기기마다 여는 법이 다르다.
 *
 * - 안드로이드: 인텐트 URL. 앱이 없으면 Play 스토어의 티맵 화면으로 간다.
 * - iOS: 앱 스킴을 먼저 열어 보고(`appUrl`), 앱이 없으면 App Store 의 티맵 화면(`url`)으로 간다
 *   — 네이버지도와 같은 방식이라 호출부(`QuickDirectionsButtons`)를 고칠 필요가 없다.
 * - 데스크톱: 열 수 있는 것이 없으므로 **단추를 내지 않는다**(null).
 *
 * **2026-11-12 고침(사장님 「티맵은 아예 연결이 안 된다」).** 안드로이드 패키지 이름이
 * `com.skt.tmap` 으로 적혀 있었는데 Play 스토어에 없는 이름이라(404) 앱이 깔려 있어도
 * 열리지 않았다. 실제 이름은 `com.skt.tmap.ku`. iOS·데스크톱은 앱이 없으면 아무 반응이 없었다.
 */
function tmapLink(
  { name, lat, lng }: Destination,
  platform: Platform,
): Pick<MapLink, 'url' | 'appUrl'> | null {
  const query = `route?goalname=${encodeURIComponent(name)}&goalx=${lng}&goaly=${lat}`;
  if (platform === 'android') {
    return {
      url: `intent://${query}#Intent;scheme=tmap;action=android.intent.action.VIEW;category=android.intent.category.BROWSABLE;package=${TMAP_ANDROID_PACKAGE};S.browser_fallback_url=${encodeURIComponent(TMAP_PLAY_STORE)};end`,
    };
  }
  if (platform === 'ios') {
    return { url: TMAP_APP_STORE, appUrl: `tmap://${query}` };
  }
  return null;
}

/**
 * 구글지도 — 외국인 방문자가 자기 나라에서 쓰던 지도. 구글 공식 Maps URLs 형식이라
 * 이 주소 하나로 앱이 있으면 앱, 없으면 웹이 열린다. 목적지는 좌표로 보낸다(이름 검색은
 * 엉뚱한 곳이 나올 수 있다). 대중교통 길찾기(`travelmode=transit`)로 연다.
 * 공식 문서: https://developers.google.com/maps/documentation/urls/get-started
 */
function googleUrl({ lat, lng }: Destination): string {
  return `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}&travelmode=transit`;
}

/** 네이버지도 웹 — 이름 검색. 좌표를 못 받는 데스크톱과, 앱이 없을 때의 대체 경로다. */
function naverWebUrl({ name, address }: Destination): string {
  const district = address ? districtOfAddress(address) : null;
  const query = district && !name.includes(district) ? `${name} ${district}` : name;
  return `https://map.naver.com/p/search/${encodeURIComponent(query)}`;
}

/**
 * 네이버지도에서 그 장소의 설명 화면(소개·사진·리뷰·영업시간)을 연다 — 길찾기가 아니다.
 * 같은 이름이 여럿일 때 엉뚱한 곳이 먼저 나오지 않게 「이름 + 시·군·구」로 찾는다.
 * 사장님 2026-12-04: 둘러볼 곳을 누르면 내비가 아니라 장소 설명이 나와야 한다.
 */
export function naverPlaceUrl(name: string, address?: string | null): string {
  return naverWebUrl({ name, address: address ?? undefined, lat: 0, lng: 0 });
}

/**
 * 네이버지도 앱 — 대중교통 길찾기(`route/public`), 목적지는 위도·경도·이름.
 * 공식 가이드: https://guide.ncloud-docs.com/docs/maps-url-scheme
 */
function naverAppQuery({ name, lat, lng }: Destination): string {
  return `route/public?dlat=${lat}&dlng=${lng}&dname=${encodeURIComponent(name)}&appname=${encodeURIComponent(APP_NAME)}`;
}

function naverLink(destination: Destination, platform: Platform): Pick<MapLink, 'url' | 'appUrl'> {
  const web = naverWebUrl(destination);
  if (platform === 'android') {
    // 앱이 없으면 S.browser_fallback_url 로 — 스토어 대신 웹 지도로 보낸다
    return {
      url: `intent://${naverAppQuery(destination)}#Intent;scheme=nmap;action=android.intent.action.VIEW;category=android.intent.category.BROWSABLE;package=com.nhn.android.nmap;S.browser_fallback_url=${encodeURIComponent(web)};end`,
    };
  }
  if (platform === 'ios') {
    return { url: web, appUrl: `nmap://${naverAppQuery(destination)}` };
  }
  return { url: web };
}

/**
 * 길찾기 링크 묶음. 국내 실사용 순(카카오맵 → 티맵 → 네이버지도) 뒤에 구글지도를
 * 붙여 고정한다(언어와 무관). `preferKorean` 은 브랜드명 라벨(카카오맵/KakaoMap 등)에만 쓴다.
 * 휴대폰은 네 개, 데스크톱은 티맵을 뺀 세 개다(티맵은 앱으로만 열린다).
 */
export function buildMapLinks(
  destination: Destination,
  preferKorean: boolean,
  platform: Platform = detectPlatform(),
): MapLink[] {
  // 브랜드명이라 번역하지 않는다 — 한국어 화면 밖에서는 로마자 표기로 통일한다.
  const kakao: MapLink = {
    provider: 'kakao',
    label: preferKorean ? '카카오맵' : 'KakaoMap',
    url: kakaoUrl(destination),
    noteKey: 'kakaoNote',
  };
  // 티맵은 휴대폰 앱으로만 열린다 — 데스크톱에서는 단추를 내지 않는다
  const tmapTarget = tmapLink(destination, platform);
  const tmap: MapLink | null = tmapTarget && {
    provider: 'tmap',
    label: preferKorean ? 'T맵' : 'T map',
    ...tmapTarget,
    noteKey: 'tmapNote',
  };
  const naver: MapLink = {
    provider: 'naver',
    label: preferKorean ? '네이버지도' : 'Naver Map',
    ...naverLink(destination, platform),
    noteKey: 'naverNote',
  };
  const google: MapLink = {
    provider: 'google',
    label: preferKorean ? '구글지도' : 'Google Maps',
    url: googleUrl(destination),
    noteKey: 'googleNote',
  };

  return [kakao, ...(tmap ? [tmap] : []), naver, google];
}

/** 좌표를 보기 좋게. 지도 앱에 직접 붙여넣을 수 있는 형식이다. */
export function formatCoordinates(lat: number, lng: number): string {
  return `${lat.toFixed(6)}, ${lng.toFixed(6)}`;
}

/**
 * 클립보드 복사. 지원하지 않는 환경에서는 false 를 돌려주고,
 * 호출부가 "길게 눌러 복사하세요" 같은 대안을 보여준다.
 */
export async function copyText(text: string): Promise<boolean> {
  try {
    if (!navigator.clipboard) return false;
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}
