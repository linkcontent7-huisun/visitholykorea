/**
 * 폰 카카오·네이버 로그인이 끝난 뒤 **시작한 주소로** 돌려보내기 (2027-01-01).
 *
 * 왜: 두 함수는 끝나면 시크릿 `APP_URL` 로 돌려보내는데, 운영 값이 `https://www.visitholykorea.com` 이다.
 * 대표 주소는 맨주소 `https://visitholykorea.com` 이고(11/7 www→맨주소 넘기기 해제), www 와 맨주소는
 * 브라우저에게 서로 다른 사이트라 로그인 정보(localStorage)를 나눠 갖지 않는다. 그래서 맨주소에서
 * 카카오·네이버로 가입한 사람이 www 에서만 로그인되고, 카드·홈 화면 아이콘으로 맨주소에 돌아오면
 * «가입했는데 로그인이 안 돼 있다»로 보였다.
 *
 * 그래서 시작할 때 앱이 `?return_to=<자기 주소>` 를 넘기고, 함수는 **허용 목록에 있는 주소만** 쿠키에
 * 담았다가 콜백에서 그리로 보낸다. 목록 밖 값은 버리고 `APP_URL` 로 간다(열린 리디렉트 방지).
 */

/** 돌아가도 되는 주소(출처만). 새 도메인을 붙이면 여기와 Supabase 인증 Redirect URLs 에 같이 넣는다. */
export const 허용_출처 = ['https://visitholykorea.com', 'https://www.visitholykorea.com'] as const;

/** 쿼리 값이 허용된 출처면 그 출처(`https://host`)를, 아니면 null. 경로·쿼리는 버린다. */
export function 허용된_출처(값: string | null | undefined): string | null {
  if (!값) return null;
  try {
    const u = new URL(값);
    const origin = `${u.protocol}//${u.host}`;
    return (허용_출처 as readonly string[]).includes(origin) ? origin : null;
  } catch {
    return null;
  }
}

/** 쿠키 한 개 읽기 — 값은 encodeURIComponent 로 넣었으므로 풀어서 돌려준다. */
export function 쿠키_읽기(cookieHeader: string | null, name: string): string | null {
  const m = (cookieHeader ?? '').match(new RegExp(`(?:^|;\\s*)${name}=([^;]+)`));
  if (!m?.[1]) return null;
  try {
    return decodeURIComponent(m[1]);
  } catch {
    return null;
  }
}

/** 시작 단계에서 심을 쿠키 — state 쿠키와 같은 수명·속성. 허용 밖이면 null(안 심음). */
export function 돌아갈_쿠키(name: string, returnTo: string | null): string | null {
  const origin = 허용된_출처(returnTo);
  if (!origin) return null;
  return `${name}=${encodeURIComponent(origin)}; Path=/; Max-Age=600; HttpOnly; Secure; SameSite=Lax`;
}

/**
 * 콜백에서 돌아갈 주소 — 쿠키의 출처가 허용 목록에 있으면 `그 출처/`, 아니면 APP_URL 그대로.
 * 끝의 `/` 는 Supabase 인증 Redirect URLs 의 `https://visitholykorea.com/**` 에 맞추려는 것이다.
 * 쿠키가 없을 때는 지금까지와 똑같이 APP_URL 을 건드리지 않는다(동작 변화 최소).
 * 쿠키를 다시 검사하는 까닭: 쿠키는 브라우저가 보내는 값이라 믿지 않는다.
 */
export function 돌아갈_주소(cookieHeader: string | null, name: string, appUrl: string): string {
  const origin = 허용된_출처(쿠키_읽기(cookieHeader, name));
  return origin ? `${origin}/` : appUrl;
}
