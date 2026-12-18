/** 성지 소식 자동 입력의 검사·저장 순서. DB 접근은 ops 로만 하므로 시험에서 가짜로 바꿀 수 있다. */

export const MAX_ITEMS = 20;
const TITLE_MAX = 120;
const SUMMARY_MAX = 400;
const SOURCE_NAME_MAX = 60;
const URL_MAX = 500;
const DAY_MS = 86_400_000;

export interface NewsItem {
  kind: unknown;
  title: unknown;
  summary: unknown;
  source_name: unknown;
  source_url: unknown;
  published_on?: unknown;
  event_start?: unknown;
  event_end?: unknown;
  site_id?: unknown;
}

export interface NewsRow {
  kind: 'news' | 'schedule';
  title: string;
  summary: string;
  source_name: string;
  source_url: string;
  published_on: string;
  event_start: string | null;
  event_end: string | null;
  site_id: string | null;
  status: 'published';
  verified_at: string;
}

/** shrine_news 한 표만 건드린다. 다른 표로 가는 길을 만들지 않는다. */
export interface IngestOps {
  existingUrls(urls: string[]): Promise<Set<string>>;
  existingSiteIds(ids: string[]): Promise<Set<string>>;
  insert(row: NewsRow): Promise<'ok' | 'duplicate'>;
  hide(sourceUrl: string): Promise<number>;
}

export interface Rejected {
  index: number;
  source_url: string | null;
  reason: string;
}

export interface IngestResult {
  inserted: string[];
  duplicate: string[];
  rejected: Rejected[];
}

export type IngestOutcome =
  | { ok: true; status: 200; body: IngestResult | { hidden: number } }
  | { ok: false; status: 400 | 422; error: string };

/** 시간을 일정하게 비교한다(길이가 달라도 같은 횟수만큼 돈다). */
export function tokenMatches(given: string | null, expected: string): boolean {
  const enc = new TextEncoder();
  const a = enc.encode(given ?? '');
  const b = enc.encode(expected);
  let diff = a.length ^ b.length;
  const len = Math.max(a.length, b.length);
  for (let i = 0; i < len; i += 1) diff |= (a[i] ?? 0) ^ (b[i] ?? 0);
  return diff === 0;
}

// 010·011·016~019 휴대전화, +82 형태까지. 숫자 사이 공백·점·하이픈 허용.
const PHONE = /(?<!\d)(?:\+?82[\s.-]*0?1|01)[016789][\s.)-]*\d{3,4}[\s.-]*\d{4}(?!\d)/;
export function hasMobileNumber(text: string): boolean {
  return PHONE.test(text);
}

function parseDay(value: unknown): number | null {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const t = Date.parse(`${value}T00:00:00Z`);
  if (Number.isNaN(t) || new Date(t).toISOString().slice(0, 10) !== value) return null;
  return t;
}

function text(value: unknown): string | null {
  return typeof value === 'string' ? value.trim() : null;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function validateUrl(value: unknown): string | null {
  const raw = text(value);
  if (!raw || raw.length > URL_MAX) return null;
  try {
    const url = new URL(raw);
    if (url.protocol !== 'https:' || !url.hostname.includes('.') || url.username || url.password) {
      return null;
    }
    return raw;
  } catch {
    return null;
  }
}

/** 한 건 검사. 통과하면 저장할 줄을, 어기면 사유를 돌려준다. site_id 존재는 따로 본다. */
export function validateItem(
  item: unknown,
  now: Date,
): { row: Omit<NewsRow, 'verified_at'> } | { reason: string } {
  if (typeof item !== 'object' || item === null) return { reason: 'item 은 객체여야 합니다' };
  const it = item as NewsItem;
  if (it.kind !== 'news' && it.kind !== 'schedule') return { reason: 'kind 는 news 또는 schedule' };
  const title = text(it.title);
  if (!title || title.length < 2 || title.length > TITLE_MAX) {
    return { reason: `title 은 2~${TITLE_MAX}자` };
  }
  const summary = text(it.summary);
  if (!summary || summary.length < 10 || summary.length > SUMMARY_MAX) {
    return { reason: `summary 는 10~${SUMMARY_MAX}자` };
  }
  const sourceName = text(it.source_name);
  if (!sourceName || sourceName.length > SOURCE_NAME_MAX) {
    return { reason: `source_name 은 1~${SOURCE_NAME_MAX}자` };
  }
  const sourceUrl = validateUrl(it.source_url);
  if (!sourceUrl) return { reason: `source_url 은 https 주소(${URL_MAX}자 이내)` };
  if (hasMobileNumber(`${title} ${summary}`)) return { reason: '휴대전화 번호가 들어 있음' };

  const today = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const published = parseDay(it.published_on);
  if (published === null) return { reason: 'published_on 은 YYYY-MM-DD' };
  if (published > today + DAY_MS) return { reason: 'published_on 이 미래' };
  if (published < today - 730 * DAY_MS) return { reason: 'published_on 이 2년보다 오래됨' };

  let start: number | null = null;
  let end: number | null = null;
  if (it.event_start != null) {
    start = parseDay(it.event_start);
    if (start === null) return { reason: 'event_start 는 YYYY-MM-DD' };
  }
  if (it.event_end != null) {
    end = parseDay(it.event_end);
    if (end === null) return { reason: 'event_end 는 YYYY-MM-DD' };
  }
  if (it.kind === 'schedule' && start === null) return { reason: 'schedule 은 event_start 필요' };
  for (const [name, t] of [
    ['event_start', start],
    ['event_end', end],
  ] as const) {
    if (t !== null && (t > today + 365 * DAY_MS || t < today - 365 * DAY_MS)) {
      return { reason: `${name} 은 오늘 기준 1년 이내` };
    }
  }
  if (start !== null && end !== null && end < start)
    return { reason: 'event_end 가 event_start 보다 앞' };

  let siteId: string | null = null;
  if (it.site_id != null) {
    if (typeof it.site_id !== 'string' || !UUID.test(it.site_id)) {
      return { reason: 'site_id 형식 오류' };
    }
    siteId = it.site_id.toLowerCase();
  }
  return {
    row: {
      kind: it.kind,
      title,
      summary,
      source_name: sourceName,
      source_url: sourceUrl,
      published_on: it.published_on as string,
      event_start: start === null ? null : (it.event_start as string),
      event_end: end === null ? null : (it.event_end as string),
      site_id: siteId,
      status: 'published',
    },
  };
}

export async function runIngest(
  body: unknown,
  ops: IngestOps,
  now: Date = new Date(),
): Promise<IngestOutcome> {
  if (typeof body !== 'object' || body === null)
    return { ok: false, status: 400, error: 'BAD_JSON' };
  const b = body as { action?: unknown; items?: unknown; source_url?: unknown };

  if (b.action === 'hide') {
    const url = validateUrl(b.source_url);
    if (!url) return { ok: false, status: 422, error: 'INVALID_SOURCE_URL' };
    return { ok: true, status: 200, body: { hidden: await ops.hide(url) } };
  }
  if (b.action !== undefined && b.action !== 'add') {
    return { ok: false, status: 422, error: 'UNKNOWN_ACTION' };
  }
  if (!Array.isArray(b.items) || b.items.length === 0) {
    return { ok: false, status: 422, error: 'ITEMS_REQUIRED' };
  }
  if (b.items.length > MAX_ITEMS)
    return { ok: false, status: 422, error: `TOO_MANY_ITEMS(max ${MAX_ITEMS})` };

  const result: IngestResult = { inserted: [], duplicate: [], rejected: [] };
  const valid: { index: number; row: Omit<NewsRow, 'verified_at'> }[] = [];
  b.items.forEach((item, index) => {
    const checked = validateItem(item, now);
    const url = (item as { source_url?: unknown } | null)?.source_url;
    if ('reason' in checked) {
      result.rejected.push({
        index,
        source_url: typeof url === 'string' ? url.slice(0, 200) : null,
        reason: checked.reason,
      });
    } else valid.push({ index, ...checked });
  });

  const existing = await ops.existingUrls(valid.map((v) => v.row.source_url));
  const sites = await ops.existingSiteIds([
    ...new Set(valid.map((v) => v.row.site_id).filter((id): id is string => id !== null)),
  ]);
  const seen = new Set<string>();
  for (const { index, row } of valid) {
    if (existing.has(row.source_url) || seen.has(row.source_url)) {
      result.duplicate.push(row.source_url);
      continue;
    }
    if (row.site_id && !sites.has(row.site_id)) {
      result.rejected.push({
        index,
        source_url: row.source_url,
        reason: 'site_id 가 holy_sites 에 없음',
      });
      continue;
    }
    seen.add(row.source_url);
    const saved = await ops.insert({ ...row, verified_at: now.toISOString() });
    (saved === 'ok' ? result.inserted : result.duplicate).push(row.source_url);
  }
  return { ok: true, status: 200, body: result };
}
