import type { CounterRow } from '../counters.repository';

/** 날짜 문자열(YYYY-MM-DD)에서 n 일 전 */
function daysAgo(today: string, n: number): string {
  const d = new Date(`${today}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() - n);
  return d.toISOString().slice(0, 10);
}

/** 오늘·최근 7일·전체 합을 뽑는다. 날짜가 없는 줄(day=null)이 전체 합이다. */
export function summarizeCounts(rows: CounterRow[], key: CounterRow['key'], today: string) {
  const mine = rows.filter((r) => r.key === key);
  const sumSince = (from: string) =>
    mine.filter((r) => r.day != null && r.day >= from).reduce((a, r) => a + r.n, 0);
  return {
    today: sumSince(today),
    week: sumSince(daysAgo(today, 6)),
    total: mine.find((r) => r.day == null)?.n ?? 0,
    recent: mine
      .filter((r) => r.day != null)
      .sort((a, b) => (b.day ?? '').localeCompare(a.day ?? ''))
      .slice(0, 14),
  };
}
