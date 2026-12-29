// 기도 트리 — 봉헌초와 기도 봉투. 메인 앱 Supabase 의 RPC(supabase/migrations/20261220120000_…)를 부른다.
// 로그인 없이 쓴다: 기기에 저장된 무작위 열쇠로 «내 초·내 봉투» 를 찾는다(기기를 바꾸면 못 찾는다).
// 3D 빌드에 DB 주소가 없으면 메인 사이트 중계 함수 /api/tree 로 부른다(2026-12-27). 표·함수가 아직 없거나(운영 DB 적용 전, 미리보기) 접속이 안 되면 «이 기기에서만 보이는 임시 저장» 으로 물러나 그대로 눌러 볼 수 있게 한다(mode === 'local').
import { sb } from './candles.ts';
import { cleanXmas, xmasVisible, type XmasCard } from './xmasCards.ts';

export const TREE = 'myeongdong';
export interface TreeCandle { intention: number; display_name: string; lit_at: string; expires_at: string; mine: boolean }
export interface MyCandle { id: string; intention: number; lit_at: string; expires_at: string; can_extend: boolean }
export interface TreeEnvelope { id: string; display_name: string; mine: boolean }
export interface MyEnvelope { id: string; body: string; is_public: boolean; created_at: string }
export interface PublicEnvelope { id: string; display_name: string; body: string; created_at: string }
export interface TreeSummary {
  mode: 'server' | 'local';
  total: number; recent: TreeCandle[]; mine: MyCandle[];
  envelopes: TreeEnvelope[]; my_envelopes: MyEnvelope[]; public_envelopes: PublicEnvelope[];
}

const KEY = 'vhk.tree.key', LOCAL = 'vhk.tree.local';
const DAY = 86_400_000;
function deviceKey(): string {
  try {
    let k = localStorage.getItem(KEY);
    if (!k) { k = crypto.randomUUID().replace(/-/g, '') + Math.random().toString(36).slice(2, 10); localStorage.setItem(KEY, k); }
    return k;
  } catch { return 'nokeynokeynokeynokey'; }
}

// ── 임시 저장(이 기기에서만) ──
interface LocalStore { candles: (MyCandle & { display_name: string; extended_on?: string })[]; envelopes: (MyEnvelope & { display_name: string })[] }
const readLocal = (): LocalStore => { try { return JSON.parse(localStorage.getItem(LOCAL) ?? '') as LocalStore; } catch { return { candles: [], envelopes: [] }; } };
const writeLocal = (s: LocalStore) => { try { localStorage.setItem(LOCAL, JSON.stringify(s)); } catch { /* 무시 */ } };
const today = () => new Date().toISOString().slice(0, 10);
function localSummary(): TreeSummary {
  const s = readLocal(), now = Date.now();
  const alive = s.candles.filter((c) => Date.parse(c.expires_at) > now);
  return {
    mode: 'local', total: alive.length,
    recent: alive.map((c) => ({ intention: c.intention, display_name: c.display_name, lit_at: c.lit_at, expires_at: c.expires_at, mine: true })),
    mine: alive.map((c) => ({ id: c.id, intention: c.intention, lit_at: c.lit_at, expires_at: c.expires_at, can_extend: c.extended_on !== today() })),
    envelopes: s.envelopes.map((e) => ({ id: e.id, display_name: e.display_name, mine: true })),
    my_envelopes: s.envelopes.map(({ id, body, is_public, created_at }) => ({ id, body, is_public, created_at })), public_envelopes: [],
  };
}

/** DB 함수 부르기 — 3D 빌드에 DB 주소가 있으면 직접, 없으면(지금 운영) 메인 사이트의 같은 주소 중계 함수 /api/tree 로(2026-12-27).
 *  3D 전용 vercel.app 주소에는 /api/tree 가 없어 오류 → 예전처럼 임시 저장으로 물러난다. */
async function rpc(fn: string, args: Record<string, unknown>): Promise<{ data: unknown; error: { message: string } | null }> {
  const c = sb();
  if (c) { const { data, error } = await c.rpc(fn, args); return { data, error: error ? { message: error.message } : null }; }
  try {
    const r = await fetch('/api/tree', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ fn, args }) });
    if (!(r.headers.get('content-type') ?? '').includes('json')) return { data: null, error: { message: 'no_api' } };
    const j = (await r.json()) as { data?: unknown; error?: unknown };
    return r.ok ? { data: j.data ?? null, error: null } : { data: null, error: { message: String(j.error ?? r.status) } };
  } catch { return { data: null, error: { message: 'offline' } }; }
}

export async function treeSummary(): Promise<TreeSummary> {
  const { data, error } = await rpc('tree_summary', { p_tree: TREE, p_key: deviceKey() });
  if (!error && data) return { mode: 'server', ...(data as Omit<TreeSummary, 'mode'>) };
  console.warn('[tree] 서버 집계를 못 불러와 임시 저장으로 보인다', error?.message);
  return localSummary();
}

export async function treeLight(intention: number, name: string, mode: 'server' | 'local'): Promise<'ok' | 'limit_reached' | 'error'> {
  if (mode === 'local') {
    const s = readLocal(), now = Date.now();
    if (s.candles.filter((c) => Date.parse(c.expires_at) > now).length >= 3) return 'limit_reached';
    s.candles.push({ id: crypto.randomUUID(), intention, display_name: name.slice(0, 12) || '순례자', lit_at: new Date(now).toISOString(), expires_at: new Date(now + 7 * DAY).toISOString(), can_extend: true });
    writeLocal(s); return 'ok';
  }
  const { error } = await rpc('tree_light', { p_tree: TREE, p_key: deviceKey(), p_intention: intention, p_name: name });
  if (!error) return 'ok';
  if (/limit_reached/.test(error.message)) return 'limit_reached';
  console.warn('[tree] 초를 저장하지 못했다', error.message); return 'error';
}
export async function treeExtend(mode: 'server' | 'local'): Promise<number> {
  if (mode === 'local') {
    const s = readLocal(), now = Date.now(); let n = 0;
    for (const c of s.candles) if (Date.parse(c.expires_at) > now && c.extended_on !== today()) { c.expires_at = new Date(Math.min(Date.parse(c.expires_at) + 2 * DAY, now + 7 * DAY)).toISOString(); c.extended_on = today(); n++; }
    writeLocal(s); return n;
  }
  const { data, error } = await rpc('tree_extend', { p_tree: TREE, p_key: deviceKey() });
  return error ? 0 : (data as number);
}

/** 연락처·주소·욕설을 거른다(서버도 같은 규칙). 문제가 있으면 안내 문장, 없으면 null */
export function screenPrayer(text: string): string | null {
  const t = text.trim();
  if (t.length < 2) return '기도를 두 글자 이상 적어 주세요';
  if (t.length > 200) return '기도는 200자까지 쓸 수 있어요';
  if (/(https?:|www\.|\.com|\.kr|@)/i.test(t) || /\d{2,4}[-. ]?\d{3,4}[-. ]?\d{4}/.test(t)) return '전화번호·주소·링크는 적을 수 없어요';
  if (/(시발|씨발|병신|개새끼|좆|지랄|fuck|shit)/i.test(t)) return '바르고 고운 말로 적어 주세요';
  return null;
}
export async function envelopeAdd(body: string, name: string, isPublic: boolean, mode: 'server' | 'local'): Promise<'ok' | 'blocked' | 'daily_limit' | 'error'> {
  if (screenPrayer(body)) return 'blocked';
  if (mode === 'local') {
    const s = readLocal();
    if (s.envelopes.filter((e) => Date.parse(e.created_at) > Date.now() - DAY).length >= 5) return 'daily_limit';
    s.envelopes.push({ id: crypto.randomUUID(), body: body.trim(), display_name: name.slice(0, 12) || '순례자', is_public: isPublic, created_at: new Date().toISOString() });
    writeLocal(s); return 'ok';
  }
  const { error } = await rpc('tree_envelope_add', { p_tree: TREE, p_key: deviceKey(), p_body: body, p_name: name, p_public: isPublic });
  if (!error) return 'ok';
  if (/blocked_content|bad_length/.test(error.message)) return 'blocked';
  if (/daily_limit/.test(error.message)) return 'daily_limit';
  console.warn('[tree] 봉투를 저장하지 못했다', error.message); return 'error';
}
export async function envelopeDelete(id: string, mode: 'server' | 'local'): Promise<void> {
  if (mode === 'local') { const s = readLocal(); s.envelopes = s.envelopes.filter((e) => e.id !== id); writeLocal(s); return; }
  await rpc('tree_envelope_delete', { p_tree: TREE, p_key: deviceKey(), p_id: id });
}
export async function envelopeReport(id: string): Promise<void> { await rpc('tree_envelope_report', { p_id: id }); }

/** 남은 시간 문장: «6일 4시간 남음» */
export function remaining(iso: string): string {
  const ms = Date.parse(iso) - Date.now();
  if (ms <= 0) return '꺼짐';
  const d = Math.floor(ms / DAY), h = Math.floor((ms % DAY) / 3_600_000);
  return d > 0 ? `${d}일 ${h}시간 남음` : `${Math.max(1, h)}시간 남음`;
}
/** 켜진 정도 0~1 (켠 뒤 7일 동안 줄어든다) */
export const lifeOf = (c: { expires_at: string }) => Math.max(0, Math.min(1, (Date.parse(c.expires_at) - Date.now()) / (7 * DAY)));

// 성탄 카드 기도 봉투(사장님 2026-12-27) — 사장님이 고른 기도만 담긴 표를 읽는 함수(get_tree_christmas_cards). 이름·코드는 없다.
// 한 번 불러온 목록은 공간을 옮겨도 다시 부르지 않는다. 함수가 아직 없거나(운영 적용 전·미리보기) 접속이 안 되면 빈 목록 — 가짜 봉투는 걸지 않는다.
// 다만 빈 목록은 기억하지 않는다(잠깐 접속이 끊겼을 때 다음 트리 열기에서 다시 부른다).
let xmasLoad: Promise<XmasCard[]> | null = null;
export function christmasCards(): Promise<XmasCard[]> {
  if (!xmasVisible()) return Promise.resolve([]);
  const p = (xmasLoad ??= (async () => {
    const c = sb();
    if (c) {
      const { data, error } = await c.rpc('get_tree_christmas_cards', { p_tree: TREE });
      if (!error) return cleanXmas(data);
      console.info('[tree] 성탄 카드 기도 봉투를 DB 에서 못 읽음', error.message);
    }
    // 3D 운영 빌드에는 DB 주소가 없다(2026-12-27 확인) → 메인 사이트의 같은 주소 함수로 읽는다(visitholykorea.com/visit/ 에서만 닿음)
    try {
      const r = await fetch('/api/tree-christmas-cards', { headers: { accept: 'application/json' } });
      if (r.ok && (r.headers.get('content-type') ?? '').includes('json')) return cleanXmas(await r.json());
    } catch { /* 3D 전용 주소(vercel.app)에서는 없다 — 빈 목록 */ }
    return [];
  })());
  void p.then((l) => { if (!l.length) xmasLoad = null; });
  return p;
}
