import { render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SettingsProvider } from '@/shared/i18n/SettingsProvider';
import { InstallGuide } from './InstallGuide';

/**
 * 안내 화면이 브라우저에 맞는 단추·그림을 실제로 그리는지 (2026-12-26).
 * UA 만 바꿔 네이버 앱·카카오톡·크롬·아이폰 사파리 네 경우를 본다.
 */
function asBrowser(userAgent: string, platform = 'Linux armv8l') {
  vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(userAgent);
  vi.spyOn(navigator, 'platform', 'get').mockReturnValue(platform);
  // jsdom 에는 matchMedia 가 없다 — 「홈 화면 앱으로 실행 중」이 아님을 돌려준다
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: false,
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
  }));
}

function renderGuide() {
  localStorage.setItem('vhk_language', 'ko');
  return render(
    <SettingsProvider>
      <InstallGuide />
    </SettingsProvider>,
  );
}

describe('InstallGuide', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('안드로이드 네이버 앱: 네이버 막대 ═ 그림 + 올라온 메뉴 그림 + 「크롬에서 열기」, ⋮ 문구는 없다', () => {
    asBrowser(
      'Mozilla/5.0 (Linux; Android 14; SM-S918N; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/131.0 Mobile Safari/537.36 NAVER(inapp; search; 2000; 12.10.2; 14)',
    );
    const { container } = renderGuide();
    expect(container.querySelector('[data-guide-kind="android-naver"]')).not.toBeNull();
    const spot = screen.getByTestId('install-spot');
    expect(spot.dataset.spot).toBe('bottom-right');
    expect(spot.dataset.glyph).toBe('lines-two');
    expect(spot.dataset.toolbar).toBe('naver');
    expect(screen.getByTestId('install-menu')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /크롬에서 열기/ })).toBeInTheDocument();
    expect(screen.getAllByText(/즐겨찾기 저장/).length).toBeGreaterThan(0);
    expect(container.textContent).not.toContain('⋮');
  });

  it('🔒 네이버 앱 2번 그림: 막대가 아니라 「홈 화면에 추가」·「즐겨찾기 저장」 글자가 보인다 (2026-12-27 사장님 요청)', () => {
    asBrowser(
      'Mozilla/5.0 (Linux; Android 14; SM-S918N; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/131.0 Mobile Safari/537.36 NAVER(inapp; search; 2000; 12.10.2; 14)',
    );
    renderGuide();
    expect(screen.getByTestId('install-menu-add').textContent).toBe('홈 화면에 추가');
    expect(screen.getByTestId('install-menu-bookmark').textContent).toBe('즐겨찾기 저장');
  });

  it('🔒 네이버 앱: 안내가 떠 있는 동안 주소창은 첫 화면(/), 닫으면 원래 주소 — 홈 화면 아이콘이 홈을 열게', () => {
    asBrowser(
      'Mozilla/5.0 (Linux; Android 14; SM-S918N; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/131.0 Mobile Safari/537.36 NAVER(inapp; search; 2000; 12.10.2; 14)',
    );
    window.history.replaceState(null, '', '/install');
    const { unmount } = renderGuide();
    expect(window.location.pathname).toBe('/');
    expect(document.title).toBe('비지트홀리코리아');
    unmount();
    expect(window.location.pathname).toBe('/install');
    window.history.replaceState(null, '', '/');
  });

  it('카카오톡 안에서는 주소를 바꾸지 않는다 — 다른 브라우저로 옮길 /install 주소가 필요하다', () => {
    asBrowser(
      'Mozilla/5.0 (Linux; Android 14; SM-S918N; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/131.0 Mobile Safari/537.36;KAKAOTALK 2410550',
    );
    window.history.replaceState(null, '', '/install');
    const { unmount } = renderGuide();
    expect(window.location.pathname).toBe('/install');
    unmount();
    window.history.replaceState(null, '', '/');
  });

  it('안드로이드 카카오톡: 카톡 안에서는 안 된다는 안내 + 「다른 브라우저로 열기」', () => {
    asBrowser(
      'Mozilla/5.0 (Linux; Android 14; SM-S918N; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/131.0 Mobile Safari/537.36;KAKAOTALK 2410550',
    );
    renderGuide();
    expect(screen.getByText(/카카오톡 안에서는/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /다른 브라우저로 열기/ })).toBeInTheDocument();
  });

  it('안드로이드 크롬(설치 창 없음): 오른쪽 위 ⋮ 를 짚는다', () => {
    asBrowser(
      'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36',
    );
    renderGuide();
    expect(screen.getByTestId('install-spot').dataset.spot).toBe('top-right');
  });

  it('아이폰 사파리 26: 아래 ⋯ 를 짚고 「홈 화면에 추가」 단계를 보인다', () => {
    asBrowser(
      'Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Mobile/15E148 Safari/604.1',
      'iPhone',
    );
    renderGuide();
    expect(screen.getByTestId('install-spot').dataset.glyph).toBe('dots-horizontal');
    expect(screen.getByText(/목록을 아래로 내려/)).toBeInTheDocument();
  });

  it('아이폰 네이버 앱: 주소 복사 단추와 주소 글자를 보인다', () => {
    asBrowser(
      'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 NAVER(inapp; search; 2000; 12.10.0; 16PRO)',
      'iPhone',
    );
    renderGuide();
    expect(screen.getByRole('button', { name: /주소 복사/ })).toBeInTheDocument();
    expect(screen.getByText(/\/install$/)).toBeInTheDocument();
  });
});
