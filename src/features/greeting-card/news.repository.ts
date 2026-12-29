import { supabase } from '@/shared/api/supabase';

/**
 * «새 성지 소식 받기» — 광고성 정보 수신에 직접 동의한 이메일만 따로 담는다(정보통신망법 제50조 사전 동의).
 * 카드에 적은 이름·기도는 여기에 쓰지 않는다(다른 목적의 정보를 홍보에 쓰지 않는다).
 * 표·함수(20261227130000 SQL)가 아직 없으면 newsReady 가 false 라 신청 칸을 아예 띄우지 않는다.
 */
export type NewsSource = 'christmas' | 'newyear';

/** 소식 신청을 받을 준비가 됐는가(SQL 적용 여부). 실패하면 false. */
export async function newsReady(): Promise<boolean> {
  try {
    const { data, error } = await supabase.rpc('news_signup_ready');
    return !error && data === true;
  } catch {
    return false;
  }
}

export const EMAIL_RE = /^[^\s@<>()[\]\\,;:"]{1,64}@[^\s@<>()[\]\\,;:"]+\.[a-z]{2,}$/i;

export type SubscribeResult =
  { ok: true; at: string } | { ok: false; reason: 'bad_email' | 'fail' };

export async function subscribeNews(
  email: string,
  language: string,
  source: NewsSource,
  consentText: string,
): Promise<SubscribeResult> {
  const e = email.trim();
  if (!EMAIL_RE.test(e) || e.length > 254) return { ok: false, reason: 'bad_email' };
  try {
    const { data, error } = await supabase.rpc('subscribe_news', {
      p_email: e,
      p_language: language,
      p_source: source,
      p_consent: true,
      p_consent_text: consentText,
    });
    if (error) return { ok: false, reason: /bad_email/.test(error.message) ? 'bad_email' : 'fail' };
    return { ok: true, at: typeof data === 'string' ? data : new Date().toISOString() };
  } catch {
    return { ok: false, reason: 'fail' };
  }
}

/** 수신 거부 — 로그인·본인인증 없이(제50조 제5항). 명단에 없어도 같은 답을 준다(남의 신청 여부를 떠볼 수 없게). */
export async function unsubscribeNews(email: string): Promise<boolean> {
  const e = email.trim();
  if (!EMAIL_RE.test(e)) return false;
  try {
    const { error } = await supabase.rpc('unsubscribe_news', { p_email: e });
    return !error;
  } catch {
    return false;
  }
}
