import { beforeEach, describe, expect, it, vi } from 'vitest';

const bump = vi.fn();
vi.mock('../counters.repository', () => ({ bumpVisit: () => bump() }));

import { pingVisitOncePerDay, seoulDay } from './visit-ping';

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
