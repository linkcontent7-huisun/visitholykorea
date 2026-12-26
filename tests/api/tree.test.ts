// /api/tree — 3D 기도 트리 중계 함수: 정해진 DB 함수 6개·인자만 통과시킨다(2026-12-27)
import { afterEach, describe, expect, it, vi } from 'vitest';
import { POST, pickArgs } from '../../api/tree';

const KEY = 'a'.repeat(32);
const req = (body: unknown) =>
  new Request('https://x/api/tree', { method: 'POST', body: JSON.stringify(body) });

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe('pickArgs', () => {
  it('정해진 인자만 남긴다', () => {
    expect(pickArgs('tree_summary', { p_tree: 'myeongdong', p_key: KEY, extra: 1 })).toEqual({
      p_tree: 'myeongdong',
      p_key: KEY,
    });
  });
  it('모르는 함수·트리·이상한 값은 막는다', () => {
    expect(pickArgs('delete_everything', { p_tree: 'myeongdong' })).toBeNull();
    expect(pickArgs('tree_summary', { p_tree: 'other', p_key: KEY })).toBeNull();
    expect(pickArgs('tree_summary', { p_tree: 'myeongdong', p_key: 'short' })).toBeNull();
    expect(
      pickArgs('tree_light', { p_tree: 'myeongdong', p_key: KEY, p_intention: 99, p_name: 'a' }),
    ).toBeNull();
    expect(pickArgs('tree_envelope_report', { p_id: "1' or 1=1" })).toBeNull();
  });
});

describe('POST /api/tree', () => {
  it('DB 주소가 없으면 503(앱은 임시 저장으로 물러난다)', async () => {
    vi.stubEnv('VITE_SUPABASE_URL', '');
    vi.stubEnv('VITE_SUPABASE_ANON_KEY', '');
    expect((await POST(req({ fn: 'tree_summary', args: {} }))).status).toBe(503);
  });
  it('통과한 요청은 그 DB 함수로만 보낸다', async () => {
    vi.stubEnv('VITE_SUPABASE_URL', 'https://x.supabase.co');
    vi.stubEnv('VITE_SUPABASE_ANON_KEY', 'k');
    const f = vi.fn(
      async (_url: string) => new Response(JSON.stringify({ total: 1 }), { status: 200 }),
    );
    vi.stubGlobal('fetch', f);
    const r = await POST(req({ fn: 'tree_summary', args: { p_tree: 'myeongdong', p_key: KEY } }));
    expect(await r.json()).toEqual({ data: { total: 1 } });
    expect(f.mock.calls[0]?.[0]).toBe('https://x.supabase.co/rest/v1/rpc/tree_summary');
  });
  it('DB 함수가 낸 오류 이름(limit_reached)을 그대로 알려 준다', async () => {
    vi.stubEnv('VITE_SUPABASE_URL', 'https://x.supabase.co');
    vi.stubEnv('VITE_SUPABASE_ANON_KEY', 'k');
    vi.stubGlobal(
      'fetch',
      vi.fn(
        async () => new Response('{"code":"P0001","message":"limit_reached"}', { status: 400 }),
      ),
    );
    const r = await POST(
      req({
        fn: 'tree_light',
        args: { p_tree: 'myeongdong', p_key: KEY, p_intention: 1, p_name: '요셉' },
      }),
    );
    expect(r.status).toBe(400);
    expect(await r.json()).toEqual({ error: 'limit_reached' });
  });
  it('모르는 함수는 DB 를 부르지 않고 400', async () => {
    vi.stubEnv('VITE_SUPABASE_URL', 'https://x.supabase.co');
    vi.stubEnv('VITE_SUPABASE_ANON_KEY', 'k');
    const f = vi.fn();
    vi.stubGlobal('fetch', f);
    expect(
      (await POST(req({ fn: 'get_christmas_gift', args: { p_code: 'abcd1234' } }))).status,
    ).toBe(400);
    expect(f).not.toHaveBeenCalled();
  });
});
