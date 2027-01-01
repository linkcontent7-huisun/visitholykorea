/**
 * 앱 안 브라우저(카카오톡·인스타그램·네이버 앱 등)에서의 로그인 (2027-01-01).
 *
 * 구글은 2021-09-30 부터 앱 안 브라우저(WebView)에서 구글 로그인을 막는다 — 누르면
 * «403 disallowed_useragent» 화면이 나오고 돌아올 길이 없다(구글 개발자 블로그 2021-06-29
 * «Upcoming security changes to Google's OAuth 2.0 authorization endpoint in embedded webviews»).
 * 새해·성탄 카드는 카카오톡으로 받아 카톡 안 화면에서 열리므로, 카드에서 가입하러 온 사람이
 * 구글 단추를 누르면 반드시 실패했다.
 *
 * 그래서 앱 안 브라우저를 알아보고, 구글은 바깥 브라우저(크롬·사파리)로 열게 안내한다.
 * 카카오·네이버·이메일은 앱 안에서도 되므로 그대로 둔다.
 *
 * 홈 화면 추가 안내의 판별(`shared/lib/install-guide.ts`·`install-prompt.ts`)은 🔒 보호 목록이라
 * 건드리지 않고, 로그인에 필요한 만큼만 여기 따로 둔다.
 */

export type InAppBrowser = 'kakao' | 'naver' | 'instagram' | 'facebook' | 'line' | 'band' | 'daum';

const 판별: readonly [InAppBrowser, RegExp][] = [
  ['kakao', /KAKAOTALK/i],
  ['naver', /NAVER\(inapp/i],
  ['instagram', /Instagram/i],
  ['facebook', /FBAN|FBAV|FB_IAB/i],
  ['line', /\bLine\//i],
  ['band', /BAND\//i],
  ['daum', /DaumApps/i],
];

/** 앱 안 브라우저면 그 앱, 아니면 null. 일반 크롬·사파리·삼성 인터넷은 null. */
export function detectInAppBrowser(ua: string): InAppBrowser | null {
  for (const [app, re] of 판별) if (re.test(ua)) return app;
  return null;
}

function isAndroid(ua: string): boolean {
  return /Android/i.test(ua);
}

/**
 * 같은 페이지를 바깥 브라우저로 여는 주소. 열 방법이 없으면 null(→ «주소 복사» 안내).
 *
 * - 카카오톡: `kakaotalk://web/openExternal?url=` — 카카오톡이 기본 브라우저로 넘겨 준다(안드로이드·아이폰).
 * - 라인: 주소에 `openExternalBrowser=1` 을 붙이면 라인이 바깥 브라우저로 연다.
 * - 그 밖의 안드로이드 앱: `intent://…;package=com.android.chrome` 로 크롬을 연다.
 * - 아이폰의 인스타그램·네이버 앱 등: 웹에서 바깥으로 여는 공식 방법이 없다 → null.
 */
export function externalBrowserUrl(app: InAppBrowser, pageUrl: string, ua: string): string | null {
  if (app === 'kakao') return `kakaotalk://web/openExternal?url=${encodeURIComponent(pageUrl)}`;
  if (app === 'line') {
    const u = new URL(pageUrl);
    u.searchParams.set('openExternalBrowser', '1');
    return u.toString();
  }
  if (isAndroid(ua)) {
    const u = new URL(pageUrl);
    return `intent://${u.host}${u.pathname}${u.search}#Intent;scheme=https;package=com.android.chrome;end`;
  }
  return null;
}
