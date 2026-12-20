// 기도 트리의 봉헌초 — 메인 앱 Supabase 의 RPC tree_summary · tree_light · tree_extend (supabase/migrations/20261220120000_…).
// 로그인 없이 쓴다: 기기에 저장된 무작위 열쇠로 «내 초» 를 찾는다(기기를 바꾸면 못 찾는다). 표·함수가 아직 없으면 null/'error' 로 조용히 물러난다.
import { sb } from './candles.ts';

export const TREE = 'myeongdong';
export interface TreeCandle { intention: number; display_name: string; lit_at: string; expires_at: string; mine: boolean }
export interface MyCandle { id: string; intention: number; lit_at: string; expires_at: string; can_extend: boolean }
export interface TreeSummary { total: number; recent: TreeCandle[]; mine: MyCandle[] }

const KEY = 'vhk.tree.key';
function deviceKey(): string {
  try {
    let k = localStorage.getItem(KEY);
    if (!k) { k = crypto.randomUUID().replace(/-/g, '') + Math.random().toString(36).slice(2, 10); localStorage.setItem(KEY, k); }
    return k;
  } catch { return 'nokeynokeynokeynokey'; }
}

export async function treeSummary(): Promise<TreeSummary | null> {
  const c = sb(); if (!c) return null;
  const { data, error } = await c.rpc('tree_summary', { p_tree: TREE, p_key: deviceKey() });
  if (error) { console.warn('[tree] 집계를 불러오지 못했다', error.message); return null; }
  return data as TreeSummary;
}
export async function treeLight(intention: number, name: string): Promise<'ok' | 'limit_reached' | 'error'> {
  const c = sb(); if (!c) return 'error';
  const { error } = await c.rpc('tree_light', { p_tree: TREE, p_key: deviceKey(), p_intention: intention, p_name: name });
  if (!error) return 'ok';
  if (/limit_reached/.test(error.message)) return 'limit_reached';
  console.warn('[tree] 초를 저장하지 못했다', error.message); return 'error';
}
export async function treeExtend(): Promise<number> {
  const c = sb(); if (!c) return 0;
  const { data, error } = await c.rpc('tree_extend', { p_tree: TREE, p_key: deviceKey() });
  return error ? 0 : (data as number);
}
/** 남은 시간 문장: «6일 4시간 남음» */
export function remaining(iso: string): string {
  const ms = Date.parse(iso) - Date.now();
  if (ms <= 0) return '꺼짐';
  const d = Math.floor(ms / 86_400_000), h = Math.floor((ms % 86_400_000) / 3_600_000);
  return d > 0 ? `${d}일 ${h}시간 남음` : `${Math.max(1, h)}시간 남음`;
}
/** 켜진 정도 0~1 (켠 뒤 7일 동안 줄어든다) */
export const lifeOf = (c: { expires_at: string }) => Math.max(0, Math.min(1, (Date.parse(c.expires_at) - Date.now()) / (7 * 86_400_000)));
