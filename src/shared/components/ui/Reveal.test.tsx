import { render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Reveal } from './Reveal';

describe('Reveal — 스크롤하면 나타나는 효과', () => {
  it('화면 관찰 기능이 없는 환경에서는 효과 없이 바로 보인다(투명하게 남지 않는다)', () => {
    render(
      <Reveal className="w-64">
        <p>성지 이야기</p>
      </Reveal>,
    );
    const text = screen.getByText('성지 이야기');
    expect(text).toBeVisible();
    expect(text.parentElement).toHaveClass('w-64');
    expect(text.parentElement?.getAttribute('style') ?? '').not.toContain('opacity');
  });

  it('화면 관찰 신호가 끝내 오지 않아도 1.2초 뒤에는 글이 보인다(안전장치)', async () => {
    class NeverObserver {
      observe() {}
      unobserve() {}
      disconnect() {}
    }
    vi.stubGlobal('IntersectionObserver', NeverObserver);
    render(
      <Reveal>
        <p>설명글</p>
      </Reveal>,
    );
    const box = screen.getByText('설명글').parentElement as HTMLElement;
    expect(box.style.opacity).toBe('0');
    await waitFor(() => expect(box.style.opacity).toBe('1'), { timeout: 4000 });
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
});
