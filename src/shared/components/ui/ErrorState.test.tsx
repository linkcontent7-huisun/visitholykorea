import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { SettingsProvider } from '@/shared/i18n/SettingsProvider';

import { ErrorState } from './ErrorState';

function wrap(ui: React.ReactElement) {
  return render(<SettingsProvider>{ui}</SettingsProvider>);
}

describe('ErrorState', () => {
  it('메시지를 alert 로 알리고, onRetry 가 있으면 다시 시도 버튼이 호출한다', () => {
    const onRetry = vi.fn();
    wrap(<ErrorState message="불러오지 못했습니다" onRetry={onRetry} />);
    expect(screen.getByRole('alert').textContent).toContain('불러오지 못했습니다');
    fireEvent.click(screen.getByRole('button'));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('onRetry 가 없으면 버튼이 없다', () => {
    wrap(<ErrorState message="실패" />);
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('inline 은 한 줄 alert', () => {
    wrap(<ErrorState inline message="저장 실패" />);
    expect(screen.getByRole('alert').textContent).toBe('저장 실패');
  });
});
