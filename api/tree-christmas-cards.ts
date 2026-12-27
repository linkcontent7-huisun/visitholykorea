/**
 * `/api/tree-christmas-cards` — 3D 성당 앞 트리에 거는 성탄 카드 기도 봉투 목록. (2026-12-27 사장님)
 *
 * 왜 따로 두나: 3D(visit-3d) 운영 빌드에는 데이터베이스 주소가 들어 있지 않아(Vercel 3D 프로젝트에 환경값이 없음)
 * 3D 가 직접 Supabase 를 부르지 못한다. 3D 는 visitholykorea.com/visit/ 아래에 붙어 있으므로 같은 주소의 이 함수를 부른다.
 * 돌려주는 것은 사장님이 고른 기도 글(id·body)뿐이다 — 이름·코드는 표에 없다. 2027-01-22 이 지나면 DB 함수가 빈 목록을 준다.
 */
export async function GET(): Promise<Response> {
  const base = process.env.VITE_SUPABASE_URL;
  const key = process.env.VITE_SUPABASE_ANON_KEY;
  const out = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), {
      status,
      headers: {
        'content-type': 'application/json; charset=utf-8',
        // 몇 분 묶어 두어 DB 부르는 횟수를 줄인다(봉투는 바뀌지 않는다)
        'cache-control': 'public, max-age=60, s-maxage=300',
      },
    });
  if (!base || !key) return out([]);
  try {
    const res = await fetch(`${base}/rest/v1/rpc/get_tree_christmas_cards`, {
      method: 'POST',
      headers: { apikey: key, authorization: `Bearer ${key}`, 'content-type': 'application/json' },
      body: JSON.stringify({ p_tree: 'myeongdong' }),
    });
    if (!res.ok) return out([]);
    const rows = (await res.json()) as { id?: unknown; body?: unknown }[];
    return out(
      Array.isArray(rows)
        ? rows
            .filter((r) => typeof r.id === 'number' && typeof r.body === 'string')
            .map((r) => ({ id: r.id, body: r.body }))
        : [],
    );
  } catch {
    return out([]);
  }
}
