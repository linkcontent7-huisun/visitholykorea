import { bumpVisit } from '../counters.repository';

const KEY = 'vhk_visit_day';

/** 한국 날짜(YYYY-MM-DD) */
export function seoulDay(now: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul' }).format(now);
}

/**
 * 이 기기에서 오늘 처음 열었을 때만 «방문 1» 을 세어 보낸다.
 * 기기에 남기는 것은 날짜 하나뿐(쿠키·식별값 없음). 저장소를 못 쓰면(사생활 보호 모드 등) 세지 않는다.
 */
export function pingVisitOncePerDay(now: Date = new Date()): boolean {
  try {
    const today = seoulDay(now);
    if (window.localStorage.getItem(KEY) === today) return false;
    window.localStorage.setItem(KEY, today);
    void bumpVisit();
    return true;
  } catch {
    return false;
  }
}
