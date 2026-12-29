import { beforeEach, describe, expect, it } from 'vitest';
import { isSharedEntrySession, isSharedUrl, markSharedEntryOnLoad } from './shared-entry';

describe('shared-entry', () => {
  beforeEach(() => sessionStorage.clear());

  it('공유로 들어오는 주소를 알아본다', () => {
    expect(isSharedUrl('/g/abcdef12', '')).toBe(true);
    expect(isSharedUrl('/c/xyz', '')).toBe(true);
    expect(isSharedUrl('/christmas', '?from=kakao')).toBe(true);
    expect(isSharedUrl('/card/ko/stephen', '')).toBe(true);
    expect(isSharedUrl('/ny/abcdef12', '')).toBe(true);
    expect(isSharedUrl('/ny/abcdef12/en', '')).toBe(true);
    expect(isSharedUrl('/newyear', '')).toBe(true);
    expect(isSharedUrl('/', '?lang=ko&utm_source=quiz-card&utm_medium=share')).toBe(true);
    expect(isSharedUrl('/', '?from=kakao')).toBe(true);
  });

  it('일반 방문은 공유가 아니다', () => {
    expect(isSharedUrl('/', '')).toBe(false);
    expect(isSharedUrl('/', '?lang=ko')).toBe(false);
    expect(isSharedUrl('/search', '?q=명동')).toBe(false);
    expect(isSharedUrl('/cardinal', '')).toBe(false);
    expect(isSharedUrl('/nyc', '')).toBe(false);
  });

  it('처음 뜰 때 표시를 남기고, 일반 주소로 시작하면 남기지 않는다', () => {
    window.history.replaceState({}, '', '/');
    markSharedEntryOnLoad();
    expect(isSharedEntrySession()).toBe(false);
    window.history.replaceState({}, '', '/?utm_medium=share');
    markSharedEntryOnLoad();
    expect(isSharedEntrySession()).toBe(true);
    window.history.replaceState({}, '', '/');
  });
});
