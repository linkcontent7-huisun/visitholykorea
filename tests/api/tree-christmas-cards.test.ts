// /api/tree-christmas-cards — 3D 트리 성탄 봉투 목록. 3D 운영 빌드에 DB 주소가 없어 이 함수로 읽는다(2026-12-27 사고)
import { afterEach, describe, expect, it, vi } from 'vitest';
import { GET } from '../../api/tree-christmas-cards';

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe('/api/tree-christmas-cards', () => {
  it('DB 주소가 없으면 빈 목록(가짜 봉투 없음)', async () => {
    vi.stubEnv('VITE_SUPABASE_URL', '');
    vi.stubEnv('VITE_SUPABASE_ANON_KEY', '');
    const r = await GET();
    expect(await r.json()).toEqual([]);
  });

  it('기도 글(id·body)만 돌려주고 다른 칸은 버린다', async () => {
    vi.stubEnv('VITE_SUPABASE_URL', 'https://x.supabase.co');
    vi.stubEnv('VITE_SUPABASE_ANON_KEY', 'k');
    const fetchMock = vi.fn(
      async (_url: string) =>
        new Response(
          JSON.stringify([
            { id: 1, body: '기도', name: '숨길 이름' },
            { id: 'x', body: 'y' },
          ]),
          { status: 200 },
        ),
    );
    vi.stubGlobal('fetch', fetchMock);
    const r = await GET();
    expect(await r.json()).toEqual([{ id: 1, body: '기도' }]);
    expect(String(fetchMock.mock.calls[0]?.[0])).toContain('/rest/v1/rpc/get_tree_christmas_cards');
  });

  it('DB 가 오류를 주면 빈 목록', async () => {
    vi.stubEnv('VITE_SUPABASE_URL', 'https://x.supabase.co');
    vi.stubEnv('VITE_SUPABASE_ANON_KEY', 'k');
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response('no', { status: 404 })),
    );
    expect(await (await GET()).json()).toEqual([]);
  });
});
