import { describe, expect, it } from 'vitest';
import { summarizeCounts } from './summarize';

describe('summarizeCounts', () => {
  const rows = [
    { day: null, key: 'visit' as const, n: 100 },
    { day: '2026-12-24', key: 'visit' as const, n: 7 },
    { day: '2026-12-20', key: 'visit' as const, n: 5 },
    { day: '2026-12-10', key: 'visit' as const, n: 50 },
    { day: '2026-12-24', key: 'christmas_card' as const, n: 3 },
  ];
  it('오늘·최근 7일·전체를 나눠 센다', () => {
    const s = summarizeCounts(rows, 'visit', '2026-12-24');
    expect(s.today).toBe(7);
    expect(s.week).toBe(12); // 12/18 이후: 24일 7 + 20일 5
    expect(s.total).toBe(100);
  });
  it('다른 종류는 섞이지 않는다', () => {
    const s = summarizeCounts(rows, 'christmas_card', '2026-12-24');
    expect(s.today).toBe(3);
    expect(s.total).toBe(0);
  });
});
