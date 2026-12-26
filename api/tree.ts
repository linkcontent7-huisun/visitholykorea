/**
 * `/api/tree` — 3D 기도 트리(봉헌초·기도 봉투)를 운영 DB 에 저장·조회하는 중계 함수. (2026-12-27 사장님 «해줘»)
 *
 * 왜 따로 두나: 3D(visit-3d) 운영 빌드에는 데이터베이스 주소가 없어(Vercel 3D 프로젝트 환경값 없음) 3D 가 직접 Supabase 를 못 부른다.
 * 그래서 그동안 초·봉투가 «이 기기에서만 보이는 임시 저장» 이었다. 3D 는 visitholykorea.com/visit/ 아래에 붙어 있으므로
 * 같은 주소의 이 함수가 정해진 DB 함수 6개만 대신 부른다(아무 함수나 부르지 못하게 이름·인자를 정해 둔다).
 * 글 거르기(연락처·욕설)·하루 한도·초 3개 한도·비공개 봉투 감추기는 DB 함수 안에 있다(20261220120000).
 */
const TREES = new Set(['myeongdong']);
const FNS: Record<string, string[]> = {
  tree_summary: ['p_tree', 'p_key'],
  tree_light: ['p_tree', 'p_key', 'p_intention', 'p_name'],
  tree_extend: ['p_tree', 'p_key'],
  tree_envelope_add: ['p_tree', 'p_key', 'p_body', 'p_name', 'p_public'],
  tree_envelope_delete: ['p_tree', 'p_key', 'p_id'],
  tree_envelope_report: ['p_id'],
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
  });

/** 들어온 값을 정해진 인자만 남기고 모양을 확인한다. 이상하면 null */
export function pickArgs(fn: string, raw: unknown): Record<string, unknown> | null {
  const keys = FNS[fn];
  if (!keys || !raw || typeof raw !== 'object') return null;
  const a = raw as Record<string, unknown>;
  const out: Record<string, unknown> = {};
  for (const k of keys) {
    const v = a[k];
    if (k === 'p_tree' && !(typeof v === 'string' && TREES.has(v))) return null;
    if (k === 'p_key' && !(typeof v === 'string' && /^[A-Za-z0-9]{16,64}$/.test(v))) return null;
    if (k === 'p_intention' && !(Number.isInteger(v) && (v as number) >= 0 && (v as number) <= 9))
      return null;
    if ((k === 'p_name' || k === 'p_body') && !(typeof v === 'string' && v.length <= 300))
      return null;
    if (k === 'p_public' && typeof v !== 'boolean') return null;
    if (k === 'p_id' && !(typeof v === 'string' && /^[0-9a-f-]{36}$/i.test(v))) return null;
    out[k] = v;
  }
  return out;
}

export async function POST(req: Request): Promise<Response> {
  const base = process.env.VITE_SUPABASE_URL;
  const key = process.env.VITE_SUPABASE_ANON_KEY;
  if (!base || !key) return json({ error: 'not_configured' }, 503);
  let body: { fn?: unknown; args?: unknown };
  try {
    body = (await req.json()) as { fn?: unknown; args?: unknown };
  } catch {
    return json({ error: 'bad_request' }, 400);
  }
  const fn = typeof body.fn === 'string' ? body.fn : '';
  const args = pickArgs(fn, body.args);
  if (!args) return json({ error: 'bad_request' }, 400);
  try {
    const res = await fetch(`${base}/rest/v1/rpc/${fn}`, {
      method: 'POST',
      headers: { apikey: key, authorization: `Bearer ${key}`, 'content-type': 'application/json' },
      body: JSON.stringify(args),
    });
    const text = await res.text();
    if (!res.ok) {
      // DB 함수가 일부러 낸 오류(limit_reached·blocked_content 등)는 이름만 돌려준다
      const m = /"message"\s*:\s*"([a-z_]{3,40})"/.exec(text);
      return json({ error: m?.[1] ?? 'db_error' }, res.status === 404 ? 404 : 400);
    }
    return json({ data: text ? (JSON.parse(text) as unknown) : null });
  } catch {
    return json({ error: 'db_unreachable' }, 502);
  }
}
