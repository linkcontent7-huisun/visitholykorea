import { bumpVisit } from '../counters.repository';

const KEY = 'vhk_visit_day';

/** 한국 날짜(YYYY-MM-DD) */
export function seoulDay(now: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul' }).format(now);
}

/** 검색엔진·수집 프로그램 표시 — 이름에 봇을 밝히는 것들 */
const BOT_UA = /bot|crawler|spider|crawling|Yeti|Bingpreview|HeadlessChrome|Lighthouse|PhantomJS/i;

/**
 * 사람이 아닌 접속인가 — 자동 조종 브라우저(`navigator.webdriver`)와 이름을 밝힌 봇은 세지 않는다.
 *
 * 2026-12-31 운영 로그: «방문»을 올린 접속 66건 중 54건이 한 클라우드(중국, IP 98개)에서 8분 간격으로
 * 들어온 자동 접속이었다. 매번 새 저장소로 들어와 «오늘 처음»이 매번 참이 되므로 하루 수십 번 세졌다.
 * 숫자가 부풀면 «사람은 오는데 가입만 안 한다»로 잘못 읽게 된다.
 * 이름을 숨긴 수집기는 여기서 다 거르지 못한다 — 줄일 뿐이다.
 */
export function looksAutomated(
  nav: { webdriver?: boolean; userAgent?: string } = navigator,
): boolean {
  return nav.webdriver === true || BOT_UA.test(nav.userAgent ?? '');
}

/**
 * 이 기기에서 오늘 처음 열었을 때만 «방문 1» 을 세어 보낸다.
 * 기기에 남기는 것은 날짜 하나뿐(쿠키·식별값 없음). 저장소를 못 쓰면(사생활 보호 모드 등) 세지 않는다.
 */
export function pingVisitOncePerDay(now: Date = new Date()): boolean {
  try {
    if (looksAutomated()) return false;
    const today = seoulDay(now);
    if (window.localStorage.getItem(KEY) === today) return false;
    window.localStorage.setItem(KEY, today);
    void bumpVisit();
    return true;
  } catch {
    return false;
  }
}
