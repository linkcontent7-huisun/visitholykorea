import { describe, expect, it } from 'vitest';
import type { ShrineNews } from '../api/shrine-news.repository';
import { claimTodaysNewsPopup, formatNewsDate, pickNewsCards } from './news-pick';

const n = (over: Partial<ShrineNews>): ShrineNews => ({
  id: Math.random().toString(36),
  kind: 'news',
  title: '소식',
  summary: '요약입니다. 열 글자 넘게.',
  sourceName: '가톨릭평화신문',
  sourceUrl: 'https://example.org/' + Math.random(),
  publishedOn: '2026-12-10',
  eventStart: null,
  eventEnd: null,
  siteId: null,
  ...over,
});

describe('pickNewsCards — 팝업 두 장 고르기', () => {
  const today = new Date(2026, 11, 14);
  it('지난 일정은 빼고, 남은 일정은 가까운 날부터', () => {
    const { schedule } = pickNewsCards(
      [
        n({ kind: 'schedule', title: '지남', eventStart: '2026-12-01', eventEnd: '2026-12-05' }),
        n({ kind: 'schedule', title: '늦게', eventStart: '2026-12-28' }),
        n({ kind: 'schedule', title: '진행 중', eventStart: '2026-12-10', eventEnd: '2026-12-24' }),
        n({ kind: 'schedule', title: '곧', eventStart: '2026-12-19' }),
      ],
      today,
    );
    expect(schedule.map((s) => s.title)).toEqual(['진행 중', '곧', '늦게']);
  });
  it('새 소식은 오늘 포함 최근 3일치만, 최신순으로', () => {
    const items = [10, 11, 12, 13, 14].map((d) =>
      n({ title: `${d}일`, publishedOn: `2026-12-${d}` }),
    );
    expect(pickNewsCards(items, today).news.map((x) => x.title)).toEqual(['14일', '13일', '12일']);
  });
  it('3일보다 오래된 소식만 있으면 빈 목록', () => {
    expect(pickNewsCards([n({ publishedOn: '2026-12-10' })], today).news).toEqual([]);
  });
  it('일정은 마지막 날까지 보이고 다음 날 사라진다', () => {
    const ev = [
      n({ kind: 'schedule', title: '전시', eventStart: '2026-12-08', eventEnd: '2026-12-24' }),
    ];
    expect(pickNewsCards(ev, new Date(2026, 11, 24)).schedule).toHaveLength(1);
    expect(pickNewsCards(ev, new Date(2026, 11, 25)).schedule).toHaveLength(0);
  });
  it('같은 날 두 번째는 false, 다음 날은 다시 true', () => {
    expect(claimTodaysNewsPopup(new Date(2026, 11, 14, 8))).toBe(true);
    expect(claimTodaysNewsPopup(new Date(2026, 11, 14, 20))).toBe(false);
    expect(claimTodaysNewsPopup(new Date(2026, 11, 15, 7))).toBe(true);
  });
});

describe('formatNewsDate', () => {
  it('하루·같은 달·다른 달', () => {
    expect(formatNewsDate('2026-12-15')).toBe('12월 15일');
    expect(formatNewsDate('2026-12-15', '2026-12-24')).toBe('12월 15일~24일');
    expect(formatNewsDate('2026-12-28', '2027-01-03')).toBe('12월 28일~1월 3일');
  });
});
