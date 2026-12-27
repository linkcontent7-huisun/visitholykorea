/**
 * 공유 링크로 들어온 방문인가 — 받은 선물·카드가 바로 보이도록 첫 창들을 띄우지 않는다
 * (사장님 2026-12-25: «창 띄우지 말게»). 어르신이 카톡 링크를 열면 언어 선택·«오늘의 성지 소식»·
 * «오늘의 퀴즈»가 차례로 떠서 받은 선물보다 먼저 보였다.
 *
 * 공유로 들어오는 주소: 성탄 선물(/g/코드·/c/코드·/christmas), 새해 카드(/ny/코드·/newyear), 세례명 카드(/card/…),
 * 퀴즈·소식 카드의 «열어보기»(utm_medium=share), 카톡에서 열린 주소(from=kakao·from=share).
 * 앱이 뜰 때 한 번 판정해 이 탭(세션)에 기억한다 — 받은 카드를 보다가 홈으로 가도 팝업이 안 뜬다.
 * 다음 날 일반 방문은 그대로(오늘의 팝업은 소비하지 않는다).
 */
const KEY = 'vhk_shared_entry';

export function isSharedUrl(pathname: string, search: string): boolean {
  if (/^\/(?:g|c|ny|card)\//.test(pathname) || /^\/(?:christmas|newyear)(?:\/|$)/.test(pathname))
    return true;
  const q = new URLSearchParams(search);
  return q.get('utm_medium') === 'share' || q.get('from') === 'kakao' || q.get('from') === 'share';
}

/** 앱이 처음 뜰 때 한 번 부른다. 공유 주소면 이 탭에 표시를 남긴다. */
export function markSharedEntryOnLoad(): void {
  if (typeof window === 'undefined') return;
  try {
    if (isSharedUrl(window.location.pathname, window.location.search)) {
      sessionStorage.setItem(KEY, '1');
    }
  } catch {
    // 저장소를 못 쓰는 브라우저 — 표시만 못 남긴다
  }
}

/** 이 탭이 공유 링크로 시작됐는가. */
export function isSharedEntrySession(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return sessionStorage.getItem(KEY) === '1';
  } catch {
    return false;
  }
}
