/**
 * 성지 소식 자동 입력. 팀장이 원문을 확인한 소식을 shrine_news 한 표에만 넣는다.
 * 서비스 롤 키는 이 함수 안에서만 읽고, 호출하는 쪽에는 NEWS_INGEST_TOKEN 만 준다.
 */
import { createClient } from 'jsr:@supabase/supabase-js@2';
import { runIngest, tokenMatches, type IngestOps } from '../_shared/shrine-news-ingest.ts';

const JSON_HEADERS = { 'Content-Type': 'application/json' };
const MAX_BODY = 64 * 1024;
// 느슨한 시도 제한: 이 인스턴스 기준 10분에 틀린 토큰 20번이면 잠시 429.
const FAIL_LIMIT = 20;
const WINDOW_MS = 10 * 60_000;
let failures: number[] = [];

function respond(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), { status, headers: JSON_HEADERS });
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') return respond(405, { error: 'METHOD_NOT_ALLOWED' });

  const expected = Deno.env.get('NEWS_INGEST_TOKEN');
  const url = Deno.env.get('SUPABASE_URL');
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!expected || expected.length < 24 || !url || !serviceKey) {
    return respond(500, { error: 'SERVER_NOT_CONFIGURED' });
  }

  const now = Date.now();
  failures = failures.filter((t) => now - t < WINDOW_MS);
  if (failures.length >= FAIL_LIMIT) return respond(429, { error: 'TOO_MANY_ATTEMPTS' });
  if (!tokenMatches(req.headers.get('x-ingest-token'), expected)) {
    failures.push(now);
    return respond(401, { error: 'UNAUTHORIZED' });
  }

  const raw = await req.text();
  if (raw.length > MAX_BODY) return respond(413, { error: 'BODY_TOO_LARGE' });
  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return respond(400, { error: 'BAD_JSON' });
  }

  const admin = createClient(url, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  // 아래 네 동작이 이 함수가 DB 에 하는 일의 전부다.
  const ops: IngestOps = {
    async existingUrls(urls) {
      if (urls.length === 0) return new Set();
      const { data, error } = await admin
        .from('shrine_news')
        .select('source_url')
        .in('source_url', urls);
      if (error) throw error;
      return new Set((data ?? []).map((r) => r.source_url as string));
    },
    async existingSiteIds(ids) {
      if (ids.length === 0) return new Set();
      const { data, error } = await admin.from('holy_sites').select('id').in('id', ids);
      if (error) throw error;
      return new Set((data ?? []).map((r) => r.id as string));
    },
    async insert(row) {
      const { error } = await admin.from('shrine_news').insert(row);
      if (error?.code === '23505') return 'duplicate';
      if (error) throw error;
      return 'ok';
    },
    async hide(sourceUrl) {
      const { data, error } = await admin
        .from('shrine_news')
        .update({ status: 'hidden' })
        .eq('source_url', sourceUrl)
        .select('id');
      if (error) throw error;
      return data?.length ?? 0;
    },
  };

  try {
    const outcome = await runIngest(body, ops);
    return outcome.ok
      ? respond(200, outcome.body)
      : respond(outcome.status, { error: outcome.error });
  } catch (error) {
    console.error('shrine-news-ingest failed', error instanceof Error ? error.message : 'unknown');
    return respond(500, { error: 'INGEST_FAILED' });
  }
});
