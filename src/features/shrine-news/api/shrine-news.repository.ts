import { supabase } from '@/shared/api/supabase';
import type { ShrineNewsRow } from '@/shared/types/database';

/** 화면에서 쓰는 소식 한 건 */
export interface ShrineNews {
  id: string;
  kind: ShrineNewsRow['kind'];
  title: string;
  summary: string;
  sourceName: string;
  sourceUrl: string;
  publishedOn: string | null;
  eventStart: string | null;
  eventEnd: string | null;
  siteId: string | null;
}

function toNews(row: ShrineNewsRow): ShrineNews {
  return {
    id: row.id,
    kind: row.kind,
    title: row.title,
    summary: row.summary,
    sourceName: row.source_name,
    sourceUrl: row.source_url,
    publishedOn: row.published_on,
    eventStart: row.event_start,
    eventEnd: row.event_end,
    siteId: row.site_id,
  };
}

/** 공개된 최근 소식 — 팝업에는 이 중 일부만 고른다(lib/news-pick). 표가 아직 없으면 빈 목록. */
export async function fetchLatestShrineNews(limit = 40): Promise<ShrineNews[]> {
  const { data, error } = await supabase
    .from('shrine_news')
    .select(
      'id, kind, title, summary, source_name, source_url, published_on, event_start, event_end, site_id, status, verified_at, created_at',
    )
    .eq('status', 'published')
    .order('published_on', { ascending: false, nullsFirst: false })
    .limit(limit);
  if (error) {
    // 운영에 표가 생기기 전(SQL 실행 전)에도 홈이 깨지지 않게 — 팝업만 안 뜬다
    console.warn('shrine_news 조회 실패', error.message);
    return [];
  }
  return ((data ?? []) as ShrineNewsRow[]).map(toNews);
}
