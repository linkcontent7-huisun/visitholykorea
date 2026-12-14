import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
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
});
