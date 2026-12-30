// 🔒 2026-12-27 사장님 지시: 「홈 화면 추가」 코드는 사장님 허락 없이 고치지 않는다. 이유·지킴이 시험은 docs/40-knowledge/보호-목록.md
/**
 * 「홈 화면에 추가」 안내를 **지금 쓰는 브라우저에 맞게** 고른다 (2026-12-26 사장님 요청).
 *
 * 예전에는 설치 창을 못 띄우면 누구에게나 「브라우저 메뉴(⋮)에서 …」 한 줄을 보여 줬다.
 * 그런데 네이버 앱에는 ⋮ 가 없고 오른쪽 아래 ≡ 만 있다 — 사장님 폰(안드로이드 네이버 앱)에서
 * 「점 3개가 안 보인다」는 지적이 나왔다. 그래서 브라우저마다 단추가 **실제로 있는 자리**를 안내한다.
 *
 * 메뉴 이름·자리 근거 (2026-12-26 확인):
 * - 네이버 앱(안드로이드): 오른쪽 아래 더보기(≡) → 「홈 화면에 추가」
 *   https://help.naver.com/service/5602/contents/277?lang=ko&osType=ANDROID
 *   사장님 폰 실측(2026-12-26): 맨 아래 네이버 막대 N·뒤로·앞으로·검색·새로고침·═(줄 두 개). 그 바로 위에
 *   우리 하단 탭 «더보기»(≡)가 있어 헷갈렸다. ═ 를 누르면 아래에서 메뉴가 올라오고, 위 칸(화면 캡처·Keep·공유·
 *   열린 페이지) 아래 목록에서 「즐겨찾기 저장」 바로 다음이 ⊕ 「홈 화면에 추가」.
 * - 삼성 인터넷: 메뉴(오른쪽 아래) → 「현재 페이지 추가」 → 「홈 화면」 → 「추가」 (쉬운 사용 모드에는 없음)
 *   https://www.samsungsvc.co.kr/solution/36791
 * - 크롬(안드로이드): 주소창 오른쪽 더보기(⋮) → 「설치 및 바로가기 만들기」 → 「설치」 (판마다 「홈 화면에 추가」)
 *   https://support.google.com/chrome/answer/9658361?co=GENIE.Platform%3DAndroid&hl=ko
 * - 사파리(iOS 26): 더 보기(⋯) → 공유 → 「홈 화면에 추가」 → 「추가」. 탭 막대가 위·아래 배치면 공유 단추 바로
 *   https://support.apple.com/guide/iphone/iph42ab2f3a7/26/ios/26
 * - 카카오톡: 안드로이드 오른쪽 아래 ⋮ → 「다른 브라우저로 열기」, 아이폰 오른쪽 아래 공유 → 브라우저 고르기
 *   https://extrememanual.net/60210 (2026-05-17 글)
 *
 * 화면 판단은 이 파일의 순수 함수 `detectGuideKind` 하나로 한다 — 시험에서 User-Agent 만 바꿔 확인할 수 있게.
 */
import { hasInstallPrompt, isIos, isStandalone } from './install-prompt';

export type GuideKind =
  /** 이미 홈 화면 앱으로 열려 있음 */
  | 'installed'
  /** 크롬·삼성 인터넷·엣지가 설치 창을 줄 수 있음 → 단추 한 번 */
  | 'prompt'
  | 'android-chrome'
  | 'android-samsung'
  | 'android-naver'
  | 'android-kakao'
  /** 인스타그램·페이스북·라인 같은 다른 앱 안 브라우저 */
  | 'android-inapp'
  | 'android-other'
  | 'ios-safari'
  /** 아이폰 크롬·엣지·파이어폭스 — iOS 16.4 부터 공유 메뉴에 「홈 화면에 추가」가 있다 */
  | 'ios-browser'
  | 'ios-naver'
  | 'ios-kakao'
  | 'ios-inapp'
  | 'desktop';

export interface GuideEnv {
  userAgent: string;
  /** 홈 화면 앱 창으로 실행 중인지 */
  standalone: boolean;
  /** 브라우저가 beforeinstallprompt 를 줬는지 */
  hasPrompt: boolean;
  /** 아이폰·아이패드인지(데스크톱 보기로 UA 가 macOS 인 경우 포함) */
  iosDevice: boolean;
}

const RE = {
  naver: /NAVER\(inapp/i,
  kakao: /KAKAOTALK/i,
  // 다음 앱·인스타그램·페이스북·라인·밴드 — 모두 앱 안 브라우저다
  otherInApp: /DaumApps|Instagram|FBAN|FBAV|FB_IAB|Line\/|BAND\//i,
  samsung: /SamsungBrowser/i,
  android: /Android/i,
  // 안드로이드 웹뷰는 UA 에 「; wv)」가 붙는다 — 앱 안 브라우저라는 뜻
  webview: /; wv\)/i,
  chrome: /Chrome\/\d+/i,
  // 크롬 이름을 달고 있는 다른 브라우저들(엣지·오페라·웨일·파이어폭스 등)은 크롬 안내가 틀린다
  notChrome: /EdgA|OPR\/|Whale|Firefox|YaBrowser|UCBrowser|MiuiBrowser|HuaweiBrowser/i,
  iosOtherBrowser: /CriOS|FxiOS|EdgiOS|OPiOS/i,
  iosSafari: /Version\/[\d.]+.*Mobile.*Safari/i,
  mobile: /Mobi|Android|iPhone|iPad|iPod/i,
};

export function detectGuideKind(env: GuideEnv): GuideKind {
  const ua = env.userAgent;
  if (env.standalone) return 'installed';
  // 앱 안 브라우저는 설치 창이 없다. 순서가 중요하다 — 네이버·카카오 UA 에도 Chrome/·Safari 가 들어 있다.
  const ios = env.iosDevice;
  if (RE.naver.test(ua)) return ios ? 'ios-naver' : 'android-naver';
  if (RE.kakao.test(ua)) return ios ? 'ios-kakao' : 'android-kakao';
  if (RE.otherInApp.test(ua)) return ios ? 'ios-inapp' : 'android-inapp';
  if (env.hasPrompt) return 'prompt';
  if (ios) {
    if (RE.iosOtherBrowser.test(ua)) return 'ios-browser';
    if (RE.iosSafari.test(ua) || /Macintosh/i.test(ua)) return 'ios-safari';
    // Safari 글자가 없는 아이폰 브라우저 = 다른 앱의 웹뷰
    return 'ios-inapp';
  }
  if (RE.android.test(ua)) {
    if (RE.webview.test(ua)) return 'android-inapp';
    if (RE.samsung.test(ua)) return 'android-samsung';
    if (RE.chrome.test(ua) && !RE.notChrome.test(ua)) return 'android-chrome';
    return 'android-other';
  }
  if (RE.mobile.test(ua)) return 'android-other';
  return 'desktop';
}

export function getGuideKind(): GuideKind {
  if (typeof navigator === 'undefined') return 'desktop';
  return detectGuideKind({
    userAgent: navigator.userAgent,
    standalone: isStandalone(),
    hasPrompt: hasInstallPrompt(),
    iosDevice: isIos(),
  });
}

/**
 * iOS 26 사파리는 공유 단추가 ⋯(더 보기) 안으로 들어갔다. 사파리 26 은 UA 의 OS 판이 18_6 에
 * 고정돼 있어 OS 대신 「Version/26」 으로 가른다. 못 가르면 옛 배치(아래 가운데 공유 단추)로 그린다 —
 * 단계 글에는 두 경우를 모두 적어 두었으니 그림이 틀려도 글로 찾을 수 있다.
 */
export function isSafari26OrLater(userAgent: string): boolean {
  const m = /Version\/(\d+)/.exec(userAgent);
  return !!m && Number(m[1]) >= 26;
}

/** 그림에서 동그라미로 짚어 줄 단추 자리 */
export type ButtonSpot = 'top-right' | 'bottom-right' | 'bottom-center' | 'top-share';
export type ButtonGlyph = 'dots-vertical' | 'lines' | 'lines-two' | 'dots-horizontal' | 'share';
/** 화면 맨 아래 브라우저 막대 모양 — 그림이 «이 줄의 맨 오른쪽»을 알아보게 그린다 */
export type ToolbarKind = 'naver' | 'generic' | 'safari' | 'center';

export interface GuideSpec {
  /** 첫 줄 안내(왜 이렇게 하는지). 없으면 생략 */
  introKey?: GuideTextKey;
  /** 차례대로 누를 단계 */
  stepKeys: GuideTextKey[];
  /** 단계 아래 덧붙임 */
  noteKey?: GuideTextKey;
  /** 그림 — 단추가 화면 어디에 있는지. 아래쪽 단추면 브라우저 막대(toolbar)를 함께 그린다 */
  spot?: { at: ButtonSpot; glyph: ButtonGlyph; toolbar?: ToolbarKind };
  /** 둘째 그림 — 단추를 누르면 올라오는 메뉴에서 고를 줄(네이버 앱, 사장님 폰 화면으로 확인) */
  menuSheet?: 'naver';
  /** 바로 누를 수 있는 단추 */
  action?: 'open-chrome' | 'open-external' | 'copy-address';
}

/** 이 파일이 쓰는 사전 키 — 사전 파일과 어긋나면 타입 검사가 잡는다 */
export type GuideTextKey =
  | 'installStepChrome1'
  | 'installStepChrome2'
  | 'installStepChrome3'
  | 'installStepSamsung1'
  | 'installStepSamsung2'
  | 'installStepSamsung3'
  | 'installNoteSamsungEasy'
  | 'installStepNaver1'
  | 'installStepNaver2'
  | 'installStepNaver3'
  | 'installNoteNaverNotSiteMenu'
  | 'installIntroKakao'
  | 'installStepKakaoAndroid1'
  | 'installStepKakaoAndroid2'
  | 'installStepReopen'
  | 'installIntroInApp'
  | 'installStepInAppAndroid1'
  | 'installStepInAppAndroid2'
  | 'installStepOther1'
  | 'installStepOther2'
  | 'installStepSafari1'
  | 'installStepSafari2'
  | 'installStepSafari3'
  | 'installNoteSafariEdit'
  | 'installStepIosBrowser1'
  | 'installStepIosBrowser2'
  | 'installIntroIosNaver'
  | 'installStepCopy1'
  | 'installStepCopy2'
  | 'installStepCopy3'
  | 'installStepKakaoIos1'
  | 'installStepKakaoIos2'
  | 'installIntroDesktop'
  | 'installNotePromptFallback';

export function guideSpec(kind: GuideKind, userAgent = ''): GuideSpec | null {
  switch (kind) {
    case 'installed':
    case 'prompt':
      return null;
    case 'android-chrome':
      return {
        stepKeys: ['installStepChrome1', 'installStepChrome2', 'installStepChrome3'],
        spot: { at: 'top-right', glyph: 'dots-vertical' },
      };
    case 'android-samsung':
      return {
        stepKeys: ['installStepSamsung1', 'installStepSamsung2', 'installStepSamsung3'],
        noteKey: 'installNoteSamsungEasy',
        spot: { at: 'bottom-right', glyph: 'lines', toolbar: 'generic' },
      };
    case 'android-naver':
      return {
        stepKeys: ['installStepNaver1', 'installStepNaver2', 'installStepNaver3'],
        noteKey: 'installNoteNaverNotSiteMenu',
        // 네이버 막대의 단추는 줄 «두» 개(═)다 — 사장님 폰 화면(2026-12-26)
        spot: { at: 'bottom-right', glyph: 'lines-two', toolbar: 'naver' },
        menuSheet: 'naver',
        action: 'open-chrome',
      };
    case 'android-kakao':
      return {
        introKey: 'installIntroKakao',
        stepKeys: ['installStepKakaoAndroid1', 'installStepKakaoAndroid2', 'installStepReopen'],
        spot: { at: 'bottom-right', glyph: 'dots-vertical', toolbar: 'generic' },
        action: 'open-external',
      };
    case 'android-inapp':
      return {
        introKey: 'installIntroInApp',
        stepKeys: ['installStepInAppAndroid1', 'installStepInAppAndroid2', 'installStepReopen'],
        action: 'open-chrome',
      };
    case 'android-other':
      return {
        stepKeys: ['installStepOther1', 'installStepOther2'],
      };
    case 'ios-safari':
      return {
        stepKeys: ['installStepSafari1', 'installStepSafari2', 'installStepSafari3'],
        noteKey: 'installNoteSafariEdit',
        spot: isSafari26OrLater(userAgent)
          ? { at: 'bottom-right', glyph: 'dots-horizontal', toolbar: 'safari' }
          : { at: 'bottom-center', glyph: 'share', toolbar: 'center' },
      };
    case 'ios-browser':
      return {
        stepKeys: ['installStepIosBrowser1', 'installStepIosBrowser2', 'installStepSafari3'],
        spot: { at: 'top-share', glyph: 'share' },
      };
    case 'ios-naver':
      return {
        introKey: 'installIntroIosNaver',
        stepKeys: ['installStepCopy1', 'installStepCopy2', 'installStepCopy3'],
        action: 'copy-address',
      };
    case 'ios-kakao':
      return {
        introKey: 'installIntroKakao',
        stepKeys: ['installStepKakaoIos1', 'installStepKakaoIos2', 'installStepCopy3'],
        spot: { at: 'bottom-right', glyph: 'share', toolbar: 'generic' },
        action: 'open-external',
      };
    case 'ios-inapp':
      return {
        introKey: 'installIntroInApp',
        stepKeys: ['installStepCopy1', 'installStepCopy2', 'installStepCopy3'],
        action: 'copy-address',
      };
    case 'desktop':
      return { introKey: 'installIntroDesktop', stepKeys: [] };
  }
}

/**
 * 설치 안내 화면 경로 — 다른 브라우저로 넘어가면 이 화면이 다시 열려 바로 설치를 이어 간다.
 * shared 는 app 을 import 할 수 없어 여기 두고, `paths.install` 이 같은 값인지 시험이 지킨다.
 */
export const INSTALL_PATH = '/install';

export function installPageUrl(origin: string): string {
  return `${origin}${INSTALL_PATH}`;
}

/**
 * 안드로이드에서 크롬으로 여는 주소. 앱 안 브라우저(웹뷰)가 intent: 주소를 받아 크롬을 띄운다.
 * 크롬이 없거나 앱이 intent 를 막으면 아무 일도 안 일어날 수 있다 — 그래서 화면에 손으로 하는 단계도 늘 같이 둔다.
 */
export function chromeIntentUrl(url: string): string {
  const u = new URL(url);
  return `intent://${u.host}${u.pathname}${u.search}#Intent;scheme=${u.protocol.replace(':', '')};package=com.android.chrome;end`;
}

/**
 * 카카오톡 안 브라우저에서 기본 브라우저로 여는 주소. 카카오 공식 문서에는 없고 개발자들이 널리 쓰는 방식이다
 * (devtalk.kakao.com/t/topic/131149). 안 되면 손으로 하는 단계가 화면에 그대로 있다.
 */
export function kakaoExternalUrl(url: string): string {
  return `kakaotalk://web/openExternal?url=${encodeURIComponent(url)}`;
}

/** 검색으로 들어왔는지 — 구글·네이버·다음·빙에서 눌러 온 첫 화면에만 설치 안내를 한 번 보여 준다 */
export function cameFromSearch(referrer: string, userAgent: string): boolean {
  if (RE.naver.test(userAgent)) return true;
  if (!referrer) return false;
  try {
    const host = new URL(referrer).hostname;
    return /(^|\.)(google\.[a-z.]+|naver\.com|daum\.net|bing\.com)$/i.test(host);
  } catch {
    return false;
  }
}
