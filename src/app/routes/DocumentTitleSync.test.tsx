import { render } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SettingsProvider } from '@/shared/i18n/SettingsProvider';
import { DICTIONARY } from '@/shared/i18n/dictionary';
import { DocumentTitleSync } from './DocumentTitleSync';
import { HOME_TITLE } from './document-title';

/**
 * 탭 제목 A안 (사장님 2026-12-11): 외국어를 직접 고른 사람만 그 언어로.
 * 검색 로봇은 언어를 고르지 않으므로(저장값 없음) 한국어 검색용 제목을 그대로 본다.
 */
function renderAt(path: string, heading: string) {
  return render(
    <SettingsProvider>
      <MemoryRouter initialEntries={[path]}>
        <h1>{heading}</h1>
        <DocumentTitleSync />
      </MemoryRouter>
    </SettingsProvider>,
  );
}

describe('DocumentTitleSync', () => {
  beforeEach(() => {
    localStorage.clear();
    document.title = HOME_TITLE;
  });
  afterEach(() => vi.restoreAllMocks());

  it('스페인어를 고른 사람: 홈은 스페인어 제목, 성지 상세는 그 언어 h1 + 앱 이름', () => {
    localStorage.setItem('vhk_language', 'es');
    const { unmount } = renderAt('/', 'Inicio');
    expect(document.title).toBe(DICTIONARY.homeDocumentTitle.es);
    unmount();
    renderAt('/sites/abc', 'Catedral de Myeongdong');
    expect(document.title).toBe('Catedral de Myeongdong | Visit Holy Korea');
  });

  it('검색 로봇(저장된 언어 없음, 영어 브라우저): 홈은 한국어 검색용 제목 그대로', () => {
    vi.spyOn(navigator, 'languages', 'get').mockReturnValue(['en-US']);
    vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(
      'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)',
    );
    renderAt('/', 'Home');
    expect(document.title).toBe(HOME_TITLE);
  });

  it('한국어를 고른 사람은 지금과 같다', () => {
    localStorage.setItem('vhk_language', 'ko');
    renderAt('/search', '성지 찾기');
    expect(document.title).toBe('성지 찾기 | Visit Holy Korea');
  });
});
