import { describe, expect, it } from 'vitest';
import {
  hasMobileNumber,
  runIngest,
  tokenMatches,
  type IngestOps,
  type NewsRow,
} from '../supabase/functions/_shared/shrine-news-ingest';

const NOW = new Date('2026-12-18T09:00:00Z');
const SITE = '11111111-1111-4111-8111-111111111111';

function fakeOps(existing: string[] = []) {
  const rows: NewsRow[] = [];
  const hidden: string[] = [];
  const ops: IngestOps = {
    async existingUrls(urls) {
      return new Set(urls.filter((u) => existing.includes(u)));
    },
    async existingSiteIds(ids) {
      return new Set(ids.filter((id) => id === SITE));
    },
    async insert(row) {
      rows.push(row);
      return 'ok';
    },
    async hide(url) {
      hidden.push(url);
      return existing.includes(url) ? 1 : 0;
    },
  };
  return { ops, rows, hidden };
}

const item = (over: Record<string, unknown> = {}) => ({
  kind: 'news',
  title: '새 성지 순례 안내',
  summary: '교구에서 겨울 성지 순례 일정을 안내했습니다. 자세한 내용은 원문을 확인하세요.',
  source_name: '가톨릭평화신문',
  source_url: 'https://example.com/a',
  published_on: '2026-12-17',
  ...over,
});

describe('성지 소식 자동 입력', () => {
  it('통과: 공개 상태와 확인 시각으로 저장한다', async () => {
    const { ops, rows } = fakeOps();
    const out = await runIngest({ items: [item({ site_id: SITE })] }, ops, NOW);
    expect(out.ok && out.body).toMatchObject({ inserted: ['https://example.com/a'], rejected: [] });
    expect(rows[0]).toMatchObject({
      status: 'published',
      verified_at: NOW.toISOString(),
      site_id: SITE,
    });
  });

  it('중복: 이미 있는 주소와 같은 묶음 안 반복은 duplicate', async () => {
    const { ops, rows } = fakeOps(['https://example.com/a']);
    const out = await runIngest(
      {
        items: [
          item(),
          item({ source_url: 'https://example.com/b' }),
          item({ source_url: 'https://example.com/b' }),
        ],
      },
      ops,
      NOW,
    );
    expect(out.ok && out.body).toMatchObject({
      inserted: ['https://example.com/b'],
      duplicate: ['https://example.com/a', 'https://example.com/b'],
    });
    expect(rows).toHaveLength(1);
  });

  it('전화번호가 있으면 그 건만 거절하고 나머지는 계속한다', async () => {
    const { ops, rows } = fakeOps();
    const out = await runIngest(
      {
        items: [
          item({ summary: '문의는 010-1234-5678 로 주세요. 많이 참여해 주세요.' }),
          item({ source_url: 'https://example.com/c' }),
        ],
      },
      ops,
      NOW,
    );
    expect(out.ok && out.body).toMatchObject({
      inserted: ['https://example.com/c'],
      rejected: [{ index: 0, reason: expect.stringContaining('휴대전화') }],
    });
    expect(rows).toHaveLength(1);
    for (const t of ['010 1234 5678', '01012345678', '+82 10-1234-5678', '011.123.4567'])
      expect(hasMobileNumber(t)).toBe(true);
    expect(hasMobileNumber('02-1234-5678, 2026-12-17')).toBe(false);
  });

  it('토큰: 같을 때만 통과(길이 다르거나 비면 거절)', () => {
    const secret = 'a'.repeat(32);
    expect(tokenMatches(secret, secret)).toBe(true);
    expect(tokenMatches('b'.repeat(32), secret)).toBe(false);
    expect(tokenMatches(secret.slice(1), secret)).toBe(false);
    expect(tokenMatches(null, secret)).toBe(false);
  });

  it('내리기: source_url 로 숨김 처리하고 건수를 돌려준다', async () => {
    const { ops, hidden } = fakeOps(['https://example.com/a']);
    const out = await runIngest({ action: 'hide', source_url: 'https://example.com/a' }, ops, NOW);
    expect(out.ok && out.body).toEqual({ hidden: 1 });
    expect(hidden).toEqual(['https://example.com/a']);
    expect((await runIngest({ action: 'hide', source_url: 'http://x.com/a' }, ops, NOW)).ok).toBe(
      false,
    );
  });

  it('21건이면 통째로 거절한다', async () => {
    const { ops, rows } = fakeOps();
    const items = Array.from({ length: 21 }, (_, i) =>
      item({ source_url: `https://example.com/${i}` }),
    );
    const out = await runIngest({ items }, ops, NOW);
    expect(out).toMatchObject({ ok: false, status: 422 });
    expect(rows).toHaveLength(0);
  });

  it('나머지 규칙: http·긴 글·없는 성지·먼 미래·일정 날짜 없음은 거절', async () => {
    const { ops, rows } = fakeOps();
    const bad = [
      item({ source_url: 'http://example.com/1' }),
      item({ source_url: 'https://example.com/2', title: 'a'.repeat(121) }),
      item({ source_url: 'https://example.com/3', summary: 'b'.repeat(401) }),
      item({
        source_url: 'https://example.com/4',
        site_id: '22222222-2222-4222-8222-222222222222',
      }),
      item({ source_url: 'https://example.com/5', kind: 'schedule', event_start: '2028-01-01' }),
      item({ source_url: 'https://example.com/6', kind: 'schedule' }),
      item({ source_url: 'https://example.com/7', published_on: '2027-03-01' }),
      item({ source_url: 'https://example.com/8', kind: 'other' }),
    ];
    const out = await runIngest({ items: bad }, ops, NOW);
    expect(out.ok && out.body).toMatchObject({ inserted: [] });
    expect(out.ok && 'rejected' in out.body && out.body.rejected).toHaveLength(8);
    expect(rows).toHaveLength(0);
    const ok = await runIngest(
      {
        items: [
          item({
            kind: 'schedule',
            source_url: 'https://example.com/9',
            event_start: '2027-06-01',
            event_end: '2027-06-02',
          }),
        ],
      },
      ops,
      NOW,
    );
    expect(ok.ok && ok.body).toMatchObject({ inserted: ['https://example.com/9'] });
  });
});
