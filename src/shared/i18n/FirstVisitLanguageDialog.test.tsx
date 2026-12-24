import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FirstVisitLanguageDialog } from './FirstVisitLanguageDialog';
import { SettingsProvider } from './SettingsProvider';

/**
 * 첫 방문 언어 고르기 창 (2026-12-11). 실제 SettingsProvider 와 localStorage 로 시험한다 —
 * 「한 번만 뜬다」는 저장 방식과 함께여야 확인할 수 있다.
 */
const LANG_KEY = 'vhk_language';

function setBrowser(languages: string[], userAgent = 'Mozilla/5.0 (iPhone) Safari/604.1') {
  vi.spyOn(navigator, 'languages', 'get').mockReturnValue(languages);
  vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(userAgent);
}

function renderApp() {
  return render(
    <SettingsProvider>
      <main>본문</main>
      <FirstVisitLanguageDialog />
    </SettingsProvider>,
  );
}

describe('FirstVisitLanguageDialog', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => vi.restoreAllMocks());

  it('저장된 언어가 없는 첫 방문에는 6개 언어 단추를 자기 이름으로 보인다', () => {
    setBrowser(['es-ES']);
    renderApp();
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    for (const name of ['한국어', 'English', 'Español', 'Français', 'Português', 'Italiano']) {
      expect(screen.getByRole('button', { name: new RegExp(name) })).toBeInTheDocument();
    }
  });

  it.each(['/g/003b770a', '/c/abc', '/christmas'])(
    '성탄 카드 선물 링크(%s)에서는 뜨지 않는다',
    (path) => {
      setBrowser(['es-ES']);
      window.history.pushState({}, '', path);
      renderApp();
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      window.history.pushState({}, '', '/');
    },
  );

  it('브라우저 언어를 미리 강조하고, 제목도 그 언어로 쓴다', () => {
    setBrowser(['fr-FR', 'en']);
    renderApp();
    expect(screen.getByRole('button', { name: /Français/ })).toHaveAttribute(
      'aria-current',
      'true',
    );
    expect(screen.getByRole('heading')).toHaveTextContent('Dans quelle langue');
  });

  it('창이 떠 있는 동안은 언어를 저장하지 않는다 — 고르지 않고 떠나면 다음에 다시 묻는다', () => {
    setBrowser(['ko-KR']);
    renderApp();
    expect(localStorage.getItem(LANG_KEY)).toBeNull();
  });

  it('고르면 그 언어로 저장하고 창을 닫는다 — 다시 열어도 안 뜬다', () => {
    setBrowser(['ko-KR']);
    const { unmount } = renderApp();
    fireEvent.click(screen.getByRole('button', { name: /Italiano/ }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(localStorage.getItem(LANG_KEY)).toBe('it');
    expect(document.documentElement.lang).toBe('it');
    unmount();

    renderApp();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('ESC 로 닫으면 브라우저 언어를 그대로 저장한다', () => {
    setBrowser(['pt-BR']);
    renderApp();
    act(() => {
      fireEvent.keyDown(document, { key: 'Escape' });
    });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(localStorage.getItem(LANG_KEY)).toBe('pt');
  });

  it('이미 언어를 저장한 사람에게는 뜨지 않는다', () => {
    localStorage.setItem(LANG_KEY, 'en');
    setBrowser(['ko-KR']);
    renderApp();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('검색 로봇·사전 렌더 도구에는 뜨지 않는다 — 본문을 가리면 검색 결과가 망가진다', () => {
    for (const ua of [
      'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)',
      'Mozilla/5.0 (compatible; Yeti/1.1; +http://naver.me/spd)',
      'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 HeadlessChrome/120.0 Safari/537.36',
    ]) {
      localStorage.clear();
      setBrowser(['ko-KR'], ua);
      const { unmount } = renderApp();
      expect(screen.queryByRole('dialog'), ua).not.toBeInTheDocument();
      expect(screen.getByText('본문')).toBeInTheDocument();
      unmount();
      vi.restoreAllMocks();
    }
  });
});
