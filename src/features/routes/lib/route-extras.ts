/**
 * 순례길의 «공식 안내 요약» 칸 — 출처·경유지(성지 표에 없는 곳 포함)·거리.
 * 2026-12-19: 전국 순례길을 늘리면서 DB 의 jsonb 칸(sources·waypoints)으로 받는다.
 *
 * jsonb 는 무엇이 들어 있을지 모르므로 화면에 쓰기 전에 걸러 낸다 — 특히 출처 링크는
 * https 만 허용한다(javascript: 같은 주소가 링크로 열리는 일을 막는다).
 */
export interface RouteSource {
  name: string;
  url: string;
  checkedOn: string | null;
}

export interface RouteWaypoint {
  name: string;
  note: string | null;
  /** 우리 성지 표에 있는 곳이면 그 id — 있으면 성지 상세로 잇는다 */
  siteId: string | null;
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

function text(v: unknown, max: number): string | null {
  return typeof v === 'string' && v.trim() ? v.trim().slice(0, max) : null;
}

export function parseRouteSources(raw: unknown): RouteSource[] {
  if (!Array.isArray(raw)) return [];
  const out: RouteSource[] = [];
  for (const item of raw) {
    if (!isRecord(item)) continue;
    const name = text(item.name, 80);
    const url = text(item.url, 500);
    if (!name || !url) continue;
    let parsed: URL;
    try {
      parsed = new URL(url);
    } catch {
      continue;
    }
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') continue;
    out.push({ name, url: parsed.toString(), checkedOn: text(item.checkedOn, 10) });
  }
  return out;
}

export function parseRouteWaypoints(raw: unknown): RouteWaypoint[] {
  if (!Array.isArray(raw)) return [];
  const out: RouteWaypoint[] = [];
  for (const item of raw) {
    if (!isRecord(item)) continue;
    const name = text(item.name, 60);
    if (!name) continue;
    out.push({ name, note: text(item.note, 120), siteId: text(item.siteId, 64) });
  }
  return out;
}
