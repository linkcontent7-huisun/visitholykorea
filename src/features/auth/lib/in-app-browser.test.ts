import { describe, expect, it } from 'vitest';
import { detectInAppBrowser, externalBrowserUrl } from './in-app-browser';

// 실제 앱들이 보내는 UA 모양(버전 숫자는 줄임)
const UA = {
  kakaoAndroid:
    'Mozilla/5.0 (Linux; Android 14; SM-S921N; wv) AppleWebKit/537.36 Chrome/140 Mobile Safari/537.36 KAKAOTALK 10.9.0',
  kakaoIphone:
    'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 KAKAOTALK 10.9.0',
  instaIphone:
    'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Instagram 350.0.0',
  instaAndroid:
    'Mozilla/5.0 (Linux; Android 14; wv) AppleWebKit/537.36 Chrome/140 Mobile Safari/537.36 Instagram 350.0.0 Android',
  naverIphone:
    'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 NAVER(inapp; search; 2000; 12.10.0)',
  line: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 Mobile Line/14.0.0',
  chromeAndroid:
    'Mozilla/5.0 (Linux; Android 14; SM-S921N) AppleWebKit/537.36 Chrome/140 Mobile Safari/537.36',
  safariIphone:
    'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 Version/18.1 Mobile/15E148 Safari/604.1',
  samsung:
    'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 SamsungBrowser/27.0 Chrome/125 Mobile Safari/537.36',
};

const PAGE = 'https://visitholykorea.com/login?signup=1';

describe('detectInAppBrowser — 구글 로그인이 막히는 앱 안 화면', () => {
  it('카카오톡·인스타그램·네이버 앱·라인을 알아본다', () => {
    expect(detectInAppBrowser(UA.kakaoAndroid)).toBe('kakao');
    expect(detectInAppBrowser(UA.kakaoIphone)).toBe('kakao');
    expect(detectInAppBrowser(UA.instaIphone)).toBe('instagram');
    expect(detectInAppBrowser(UA.naverIphone)).toBe('naver');
    expect(detectInAppBrowser(UA.line)).toBe('line');
  });
  it('크롬·사파리·삼성 인터넷은 앱 안 화면이 아니다 — 구글 단추를 막으면 안 된다', () => {
    expect(detectInAppBrowser(UA.chromeAndroid)).toBeNull();
    expect(detectInAppBrowser(UA.safariIphone)).toBeNull();
    expect(detectInAppBrowser(UA.samsung)).toBeNull();
  });
});

describe('externalBrowserUrl — 같은 화면을 바깥 브라우저로', () => {
  it('카카오톡은 openExternal 로 넘긴다(안드로이드·아이폰 모두)', () => {
    const want = `kakaotalk://web/openExternal?url=${encodeURIComponent(PAGE)}`;
    expect(externalBrowserUrl('kakao', PAGE, UA.kakaoAndroid)).toBe(want);
    expect(externalBrowserUrl('kakao', PAGE, UA.kakaoIphone)).toBe(want);
  });
  it('라인은 openExternalBrowser=1 을 붙인다', () => {
    expect(externalBrowserUrl('line', PAGE, UA.line)).toBe(
      'https://visitholykorea.com/login?signup=1&openExternalBrowser=1',
    );
  });
  it('안드로이드 인스타그램은 크롬 intent 로 연다', () => {
    expect(externalBrowserUrl('instagram', PAGE, UA.instaAndroid)).toBe(
      'intent://visitholykorea.com/login?signup=1#Intent;scheme=https;package=com.android.chrome;end',
    );
  });
  it('아이폰 인스타그램·네이버 앱은 여는 방법이 없다 → null(주소 복사 안내)', () => {
    expect(externalBrowserUrl('instagram', PAGE, UA.instaIphone)).toBeNull();
    expect(externalBrowserUrl('naver', PAGE, UA.naverIphone)).toBeNull();
  });
});
