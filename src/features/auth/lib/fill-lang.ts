import type { User } from '@supabase/supabase-js';

/** 이 시간 안에 만든 계정만 언어를 채운다 — 옛 계정의 언어를 지금 화면 언어로 «추측해 덮지» 않으려고 */
const NEW_ACCOUNT_MS = 24 * 60 * 60 * 1000;

/**
 * 소셜로 가입한 사람은 가입 때 `lang` 이 비어 있다(이메일 가입만 넘긴다). 가입 직후 처음 앱에 돌아왔을 때
 * 화면 언어를 한 번 채워, «어느 언어 사람이 가입했나»를 볼 수 있게 한다. 이미 값이 있으면 그대로 둔다.
 */
export function shouldFillLang(user: User, now: number = Date.now()): boolean {
  const lang = (user.user_metadata as { lang?: unknown } | undefined)?.lang;
  if (typeof lang === 'string' && lang.length > 0) return false;
  const created = Date.parse(user.created_at);
  return Number.isFinite(created) && now - created >= 0 && now - created < NEW_ACCOUNT_MS;
}
