import { paths } from '@/app/routes/paths';
import { supabase } from '@/shared/api/supabase';
import { ENABLED_LANGUAGES, type Language } from '@/shared/i18n/dictionary';

export async function signInWithEmail(email: string, password: string) {
  return supabase.auth.signInWithPassword({ email, password });
}

/**
 * 가입 — 인증 메일을 **화면에서 고른 언어로** 보내기 위해 `lang` 을 함께 넘긴다.
 *
 * Supabase 는 언어별 메일 서식을 따로 두는 기능이 없다. 대신 서식이 Go 템플릿이라
 * `{{ if eq .Data.lang "ko" }}` 처럼 가입자 메타데이터로 갈라 쓸 수 있다 —
 * 그 `.Data.lang` 이 여기서 넘기는 값이다 (`supabase/auth-emails/` 의 서식과 한 쌍).
 * 값이 비면 서식이 영어로 떨어지므로, 모르는 값은 넘기지 않고 영어로 둔다.
 */
export async function signUpWithEmail(
  email: string,
  password: string,
  name: string,
  language: Language = 'ko',
) {
  return supabase.auth.signUp({
    email,
    password,
    options: { data: { name, lang: mailLanguage(language) } },
  });
}

/** 메일 서식이 아는 언어만 넘긴다 — 오타·옛 값이 들어오면 영어로 보낸다. */
export function mailLanguage(language: string): Language {
  return (ENABLED_LANGUAGES as string[]).includes(language) ? (language as Language) : 'en';
}

/**
 * 소셜 로그인 (OAuth).
 *
 * 구글·카카오·페이스북은 Supabase 공식 제공자다. 동작하려면 Supabase 대시보드
 * Authentication → Providers 에서 각 제공자를 켜고 클라이언트 ID·시크릿을 넣어야
 * 한다. 로그인 후에는 원래 화면으로 돌아온다.
 */
export async function signInWithOAuth(provider: 'google' | 'kakao' | 'facebook') {
  // 스마트폰의 카카오는 카카오톡 앱 간편로그인으로 — Supabase 제공자(REST)는 아이디·비밀번호를
  // 치게 해서 사장님 지적(2026-09-19). kakao-auth 함수가 상태 쿠키를 발급하고 앱의 SDK 페이지로 보낸다.
  if (provider === 'kakao' && isMobileBrowser()) {
    window.location.href = functionLoginUrl('kakao-auth');
    return { data: { provider, url: null }, error: null };
  }
  return supabase.auth.signInWithOAuth({
    provider,
    options: { redirectTo: window.location.origin },
  });
}

/** 카카오톡 앱이 깔려 있을 만한 기기 — 안드로이드·아이폰·아이패드. PC 는 REST 로그인이 더 낫다(앱이 없다). */
export function isMobileBrowser(ua: string = navigator.userAgent): boolean {
  return /Android|iPhone|iPad|iPod/i.test(ua);
}

/**
 * 네이버 로그인.
 *
 * 네이버는 Supabase 공식 제공자가 아니라서 Edge Function(naver-auth)이 OAuth 를
 * 대신 처리한다. 함수가 네이버 인증 → 사용자 생성 → 세션 발급까지 끝내고
 * 앱으로 돌려보낸다. supabase/functions/naver-auth 참고.
 */
export function signInWithNaver() {
  window.location.href = functionLoginUrl('naver-auth');
}

/**
 * 카카오·네이버 로그인 함수의 시작 주소 — 지금 주소(`origin`)를 `return_to` 로 넘긴다(2027-01-01).
 * 함수는 허용된 주소(맨주소·www)일 때만 끝난 뒤 그리로 돌려보낸다. 안 넘기면 시크릿 APP_URL(www)로 가서
 * 맨주소에서 가입한 사람이 맨주소에선 로그인 안 된 것처럼 보였다(`supabase/functions/_shared/return-origin.ts`).
 */
export function functionLoginUrl(
  fn: 'kakao-auth' | 'naver-auth',
  origin: string = window.location.origin,
  base: string = import.meta.env.VITE_SUPABASE_URL,
): string {
  return `${base}/functions/v1/${fn}/login?return_to=${encodeURIComponent(origin)}`;
}

/**
 * 표시 이름 바꾸기 — `user_metadata.name`. 성공하면 Supabase 가 USER_UPDATED 를 보내
 * `useSession` 이 새 이름을 받는다 (2026-09-21, 계정 설정 「준비 중」 해소).
 */
export async function updateMyName(name: string): Promise<{ success: boolean }> {
  const trimmed = name.trim();
  if (!trimmed) return { success: false };
  const { error } = await supabase.auth.updateUser({ data: { name: trimmed } });
  return { success: !error };
}

/**
 * 비밀번호 재설정 메일 보내기 — 기존 이메일 가입자 누구나 쓸 수 있다(2026-11-01 사장님 요청).
 * 메일의 링크를 누르면 `/reset-password` 로 돌아오고, supabase-js 가 URL 의 토큰으로 로그인시킨다.
 * 돌아올 주소는 운영 허용 목록(`visitholykorea.com/**`)에 들어 있다(11/1 관리 API 로 확인).
 * 메일 언어는 가입 때 넣은 `lang` 으로 서식(`supabase/auth-emails/recovery.html`)이 고른다.
 */
export async function sendPasswordResetMail(email: string): Promise<{ success: boolean }> {
  const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
    redirectTo: `${window.location.origin}${paths.resetPassword}`,
  });
  return { success: !error };
}

/** 비밀번호 바꾸기 — 이메일 가입자용. 6자 미만은 Supabase 가 거절한다. */
export async function updateMyPassword(password: string): Promise<{ success: boolean }> {
  if (password.length < 6) return { success: false };
  const { error } = await supabase.auth.updateUser({ password });
  return { success: !error };
}

/**
 * 비밀번호 칸을 보여 줄 계정인가 — 이메일로 가입한 계정만. 카카오·구글·네이버 계정은
 * 비밀번호가 없으므로 그 칸을 그리지 않는다(없는 기능을 보여 주지 않는 원칙).
 */
export function hasEmailPassword(
  user: { identities?: { provider?: string }[] | null } | null | undefined,
): boolean {
  return Boolean(user?.identities?.some((identity) => identity.provider === 'email'));
}

export async function signOut() {
  return supabase.auth.signOut();
}

export async function deleteMyAccount(): Promise<{ success: boolean }> {
  const { data, error: sessionError } = await supabase.auth.getSession();
  if (sessionError || !data.session) return { success: false };

  const { data: result, error } = await supabase.functions.invoke<{ success: boolean }>(
    'delete-account',
    {
      method: 'POST',
      headers: { Authorization: `Bearer ${data.session.access_token}` },
    },
  );
  if (error || result?.success !== true) return { success: false };

  // 서버에서 계정 삭제가 확정된 뒤 기기에 남은 로그인 정보만 지운다.
  await supabase.auth.signOut({ scope: 'local' });
  return { success: true };
}
