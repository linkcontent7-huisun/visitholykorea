import { describe, expect, it } from 'vitest';
import { paths } from '@/app/routes/paths';
import { DICTIONARY } from '@/shared/i18n/dictionary';
import {
  cameFromSearch,
  chromeIntentUrl,
  detectGuideKind,
  guideSpec,
  INSTALL_PATH,
  kakaoExternalUrl,
  type GuideKind,
} from './install-guide';

/**
 * 「홈 화면에 추가」 안내 고르기 (2026-12-26).
 * 사장님 폰(안드로이드 네이버 앱)에서 ⋮ 안내가 떠서 찾지 못한 일이 시작이다 — 브라우저마다 맞는 안내가 나오는지 지킨다.
 */
const UA = {
  naverAndroid:
    'Mozilla/5.0 (Linux; Android 14; SM-S918N Build/UP1A.231005.007; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/131.0.6778.135 Mobile Safari/537.36 NAVER(inapp; search; 2000; 12.10.2; 14)',
  naverIos:
    'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 NAVER(inapp; search; 2000; 12.10.0; 16PRO)',
  kakaoAndroid:
    'Mozilla/5.0 (Linux; Android 14; SM-S918N Build/UP1A.231005.007; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/131.0.6778.135 Mobile Safari/537.36;KAKAOTALK 2410550',
  kakaoIos:
    'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 KAKAOTALK 10.9.5',
  samsung:
    'Mozilla/5.0 (Linux; Android 14; SAMSUNG SM-S918N) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/27.0 Chrome/125.0.0.0 Mobile Safari/537.36',
  chromeAndroid:
    'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36',
  edgeAndroid:
    'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36 EdgA/131.0.0.0',
  instagramAndroid:
    'Mozilla/5.0 (Linux; Android 14; Pixel 8 Build/AP2A; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/131.0.0.0 Mobile Safari/537.36 Instagram 350.0.0.0.0 Android',
  webviewAndroid:
    'Mozilla/5.0 (Linux; Android 14; Pixel 8 Build/AP2A; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/131.0.0.0 Mobile Safari/537.36',
  safari26:
    'Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Mobile/15E148 Safari/604.1',
  safari17:
    'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1',
  chromeIos:
    'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/131.0.6778.73 Mobile/15E148 Safari/604.1',
  desktopChrome:
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
};

const kind = (
  userAgent: string,
  extra: Partial<{ standalone: boolean; hasPrompt: boolean }> = {},
) =>
  detectGuideKind({
    userAgent,
    standalone: false,
    hasPrompt: false,
    iosDevice: /iPhone|iPad/.test(userAgent),
    ...extra,
  });

describe('detectGuideKind', () => {
  it.each<[keyof typeof UA, GuideKind]>([
    ['naverAndroid', 'android-naver'],
    ['naverIos', 'ios-naver'],
    ['kakaoAndroid', 'android-kakao'],
    ['kakaoIos', 'ios-kakao'],
    ['samsung', 'android-samsung'],
    ['chromeAndroid', 'android-chrome'],
    ['edgeAndroid', 'android-other'],
    ['instagramAndroid', 'android-inapp'],
    ['webviewAndroid', 'android-inapp'],
    ['safari26', 'ios-safari'],
    ['safari17', 'ios-safari'],
    ['chromeIos', 'ios-browser'],
    ['desktopChrome', 'desktop'],
  ])('%s → %s', (name, expected) => {
    expect(kind(UA[name])).toBe(expected);
  });

  it('설치 창을 받은 크롬·삼성 인터넷은 단추 한 번(prompt)', () => {
    expect(kind(UA.chromeAndroid, { hasPrompt: true })).toBe('prompt');
    expect(kind(UA.samsung, { hasPrompt: true })).toBe('prompt');
  });

  it('앱 안 브라우저는 설치 창 신호가 있어도 앱 안 안내를 먼저 — 네이버·카카오는 설치 창이 없다', () => {
    expect(kind(UA.naverAndroid, { hasPrompt: true })).toBe('android-naver');
    expect(kind(UA.kakaoAndroid, { hasPrompt: true })).toBe('android-kakao');
  });

  it('홈 화면 앱으로 열려 있으면 installed', () => {
    expect(kind(UA.naverAndroid, { standalone: true })).toBe('installed');
  });
});

describe('guideSpec — 단추 자리', () => {
  it('네이버 앱(안드로이드)은 맨 아래 네이버 막대의 ═(줄 두 개)를 짚고, 올라온 메뉴 그림과 크롬 단추를 준다', () => {
    const spec = guideSpec('android-naver')!;
    // 2026-12-26 사장님 폰: 막대 없이 ≡ 만 그렸더니 바로 위 우리 «더보기»를 눌렀다
    expect(spec.spot).toEqual({ at: 'bottom-right', glyph: 'lines-two', toolbar: 'naver' });
    expect(spec.menuSheet).toBe('naver');
    expect(DICTIONARY.installStepNaver1.ko).toContain('맨 아래 네이버 막대');
    expect(DICTIONARY.installStepNaver2.ko).toContain('즐겨찾기 저장');
    expect(spec.action).toBe('open-chrome');
    // 사장님이 찾지 못했던 옛 문구(⋮)가 네이버 안내에 섞이지 않는다
    for (const key of spec.stepKeys) expect(DICTIONARY[key].ko).not.toContain('⋮');
  });

  it('크롬은 오른쪽 위 ⋮, 삼성 인터넷은 오른쪽 아래 ≡', () => {
    expect(guideSpec('android-chrome')!.spot).toEqual({ at: 'top-right', glyph: 'dots-vertical' });
    expect(guideSpec('android-samsung')!.spot).toEqual({
      at: 'bottom-right',
      glyph: 'lines',
      toolbar: 'generic',
    });
  });

  it('사파리 26 은 ⋯(더 보기), 그 전 판은 아래 가운데 공유 단추를 그린다', () => {
    expect(guideSpec('ios-safari', UA.safari26)!.spot).toEqual({
      at: 'bottom-right',
      glyph: 'dots-horizontal',
      toolbar: 'safari',
    });
    expect(guideSpec('ios-safari', UA.safari17)!.spot).toEqual({
      at: 'bottom-center',
      glyph: 'share',
      toolbar: 'center',
    });
  });

  it('아래 막대에 단추가 있는 브라우저는 모두 «맨 아래 … 막대»라고 적는다 — 사이트 하단 탭과 헷갈리지 않게', () => {
    for (const key of [
      'installStepNaver1',
      'installStepSamsung1',
      'installStepKakaoAndroid1',
      'installStepKakaoIos1',
      'installStepSafari1',
    ] as const) {
      expect(DICTIONARY[key].ko, key).toContain('맨 아래');
    }
  });

  it('아이폰 네이버 앱·다른 앱 안은 주소 복사 단추', () => {
    expect(guideSpec('ios-naver')!.action).toBe('copy-address');
    expect(guideSpec('ios-inapp')!.action).toBe('copy-address');
  });
});

describe('다른 브라우저로 여는 주소', () => {
  it('크롬 intent 주소는 같은 화면(/install)을 크롬 패키지로 연다', () => {
    expect(chromeIntentUrl('https://visitholykorea.com/install')).toBe(
      'intent://visitholykorea.com/install#Intent;scheme=https;package=com.android.chrome;end',
    );
  });

  it('카카오톡 외부 브라우저 주소는 URL 을 인코딩해 넘긴다', () => {
    expect(kakaoExternalUrl('https://visitholykorea.com/install')).toBe(
      'kakaotalk://web/openExternal?url=https%3A%2F%2Fvisitholykorea.com%2Finstall',
    );
  });

  it('shared 의 INSTALL_PATH 와 라우트 주소가 같다', () => {
    expect(INSTALL_PATH).toBe(paths.install);
  });
});

describe('🔒 홈 화면 아이콘은 첫 화면(/)을 연다', () => {
  it('설치(PWA)의 start_url 이 / 다 — 크롬·삼성 인터넷 «설치»는 이 주소로 열린다', async () => {
    const { readFileSync } = await import('node:fs');
    const { resolve } = await import('node:path');
    const config = readFileSync(resolve(__dirname, '../../../vite.config.ts'), 'utf-8');
    expect(config).toMatch(/start_url:\s*'\/'/);
    expect(config).toMatch(/scope:\s*'\/'/);
  });
});

describe('🔒 사장님 허락 없이 수정 금지 표시', () => {
  it('홈 화면 추가 파일마다 첫 줄에 🔒 표시가 있다 — 지우려면 사장님 허락이 먼저다', async () => {
    const { readFileSync } = await import('node:fs');
    const { resolve } = await import('node:path');
    const root = resolve(__dirname, '../../..');
    for (const f of [
      'src/shared/lib/install-guide.ts',
      'src/shared/lib/install-prompt.ts',
      'src/shared/hooks/use-shortcut-points-home.ts',
      'src/shared/components/ui/InstallGuide.tsx',
      'src/shared/components/ui/InstallSpotIllustration.tsx',
      'src/shared/components/ui/InstallMenuIllustration.tsx',
      'src/shared/components/ui/InstallShareSheet.tsx',
      'src/shared/components/ui/SearchInstallHint.tsx',
      'src/shared/components/ui/InstallBanner.tsx',
      'src/pages/InstallPage.tsx',
    ]) {
      expect(readFileSync(resolve(root, f), 'utf-8'), f).toContain('🔒 2026-12-27');
    }
  });
});

describe('cameFromSearch', () => {
  it.each([
    'https://www.google.com/',
    'https://www.google.co.kr/',
    'https://m.search.naver.com/search.naver?query=x',
    'https://search.daum.net/search?q=x',
  ])('%s 에서 왔으면 true', (ref) => {
    expect(cameFromSearch(ref, UA.chromeAndroid)).toBe(true);
  });

  it('네이버 앱 안이면 referrer 가 비어도 true', () => {
    expect(cameFromSearch('', UA.naverAndroid)).toBe(true);
  });

  it('카톡 링크·직접 입력·다른 사이트는 false', () => {
    expect(cameFromSearch('', UA.kakaoAndroid)).toBe(false);
    expect(cameFromSearch('https://example.com/', UA.chromeAndroid)).toBe(false);
    expect(cameFromSearch('https://notgoogle.com/', UA.chromeAndroid)).toBe(false);
  });
});
