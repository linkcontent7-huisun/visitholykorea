import type { ShrineNews } from '../api/shrine-news.repository';

/** 팝업 한 장에 넣는 소식 수 — 휴대폰 한 화면에서 넘기지 않고 훑어볼 만큼 */
export const NEWS_PER_CARD = 6;

/** 새로 올라온 소식은 오늘 포함 최근 3일치만(사장님 2026-12-18) */
export const NEWS_RECENT_DAYS = 3;

const SHOWN_KEY = 'vhk-shrine-news-popup-day';

export function dayKey(date: Date): string {
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${mm}-${dd}`;
}

/**
 * 팝업 두 장의 내용을 고른다.
 * - 눈여겨볼 일정: 아직 끝나지 않은 일정(끝날 또는 시작일이 오늘 이후)을 가까운 날부터
 * - 새로 올라온 소식: 오늘 포함 최근 3일 안에 올라온 소식만 최신순으로(지난 일정은 «소식»으로 보지 않고 뺀다)
 */
export function pickNewsCards(all: ShrineNews[], today: Date = new Date()) {
  const todayKey = dayKey(today);
  const lastDay = (n: ShrineNews) => n.eventEnd ?? n.eventStart;
  const schedule = all
    .filter((n) => n.kind === 'schedule' && (lastDay(n) ?? todayKey) >= todayKey)
    .sort((a, b) => (a.eventStart ?? '').localeCompare(b.eventStart ?? ''))
    .slice(0, NEWS_PER_CARD);
  const oldest = new Date(today);
  oldest.setDate(oldest.getDate() - (NEWS_RECENT_DAYS - 1));
  const oldestKey = dayKey(oldest);
  const news = all
    .filter((n) => n.kind === 'news' && (n.publishedOn ?? '') >= oldestKey)
    .sort((a, b) => (b.publishedOn ?? '').localeCompare(a.publishedOn ?? ''))
    .slice(0, NEWS_PER_CARD);
  return { news, schedule };
}

/** 이 방문(탭·앱을 연 동안)에 이미 띄웠으면 false — 새로 열 때마다 한 번(사장님 2026-12-14). */
export function claimTodaysNewsPopup(date: Date = new Date()): boolean {
  try {
    const today = dayKey(date);
    if (sessionStorage.getItem(SHOWN_KEY) === today) return false;
    sessionStorage.setItem(SHOWN_KEY, today);
  } catch {
    // 저장소를 못 쓰면 그대로 보여 준다
  }
  return true;
}

/** «12월 15일» / «12월 15일~24일» / «12월 28일~1월 3일» */
export function formatNewsDate(start: string | null, end?: string | null): string {
  if (!start) return '';
  const md = (iso: string) => {
    const [, m, d] = iso.split('-').map(Number);
    return { m, d };
  };
  const a = md(start);
  if (!end || end === start) return `${a.m}월 ${a.d}일`;
  const b = md(end);
  return b.m === a.m ? `${a.m}월 ${a.d}일~${b.d}일` : `${a.m}월 ${a.d}일~${b.m}월 ${b.d}일`;
}
