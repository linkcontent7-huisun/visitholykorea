import { beforeEach, describe, expect, it, vi } from 'vitest';

const bump = vi.fn();
vi.mock('../counters.repository', () => ({ bumpVisit: () => bump() }));

import { looksAutomated, pingVisitOncePerDay, seoulDay } from './visit-ping';

describe('pingVisitOncePerDay', () => {
  beforeEach(() => {
    window.localStorage.clear();
    bump.mockClear();
  });
  it('하루에 한 기기당 한 번만 센다', () => {
    const d = new Date('2026-12-24T03:00:00Z');
    expect(pingVisitOncePerDay(d)).toBe(true);
    expect(pingVisitOncePerDay(d)).toBe(false);
    expect(bump).toHaveBeenCalledTimes(1);
  });
  it('날짜가 바뀌면(한국 시간) 다시 센다', () => {
    expect(pingVisitOncePerDay(new Date('2026-12-24T03:00:00Z'))).toBe(true);
    expect(pingVisitOncePerDay(new Date('2026-12-25T03:00:00Z'))).toBe(true);
    expect(bump).toHaveBeenCalledTimes(2);
  });
  it('날짜는 한국 시간 기준이다(UTC 15시 = 한국 다음 날 0시)', () => {
    expect(seoulDay(new Date('2026-12-24T14:59:00Z'))).toBe('2026-12-24');
    expect(seoulDay(new Date('2026-12-24T15:00:00Z'))).toBe('2026-12-25');
  });
});

describe('looksAutomated — 기계 접속은 방문으로 세지 않는다', () => {
  it('자동 조종 브라우저와 이름을 밝힌 봇', () => {
    expect(looksAutomated({ webdriver: true, userAgent: 'Mozilla/5.0 Chrome/140' })).toBe(true);
    expect(
      looksAutomated({ userAgent: 'Mozilla/5.0 (compatible; Yeti/1.1; +https://naver.me/spd)' }),
    ).toBe(true);
    expect(looksAutomated({ userAgent: 'Mozilla/5.0 HeadlessChrome/140' })).toBe(true);
  });
  it('보통 폰·PC 브라우저는 센다', () => {
    expect(
      looksAutomated({ webdriver: false, userAgent: 'Mozilla/5.0 (iPhone) Safari/604.1' }),
    ).toBe(false);
    expect(looksAutomated({ userAgent: 'Mozilla/5.0 (Windows NT 10.0) Chrome/140' })).toBe(false);
  });
});
