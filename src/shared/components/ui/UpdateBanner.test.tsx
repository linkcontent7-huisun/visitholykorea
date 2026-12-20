import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SettingsProvider } from '@/shared/i18n/SettingsProvider';
import { UpdateBanner } from './UpdateBanner';
import { UPDATE_READY_EVENT } from '@/shared/lib/update-reload';

vi.mock('@/shared/lib/sw-update-check', () => ({ startUpdateChecks: () => () => undefined }));

const renderBanner = () =>
  render(
    <SettingsProvider>
      <UpdateBanner />
    </SettingsProvider>,
  );

describe('새 버전 안내 배너', () => {
  beforeEach(() => {
    localStorage.setItem('vhk_language', 'ko');
  });
  afterEach(() => {
    localStorage.clear();
    window.vhkUpdateReady = false;
  });

  it('새 판이 없으면 아무것도 그리지 않는다', () => {
    const { container } = renderBanner();
    expect(container).toBeEmptyDOMElement();
  });

  it('새 판 신호가 오면 뜨고, 「나중에」로 가릴 수 있다', () => {
    renderBanner();
    window.vhkUpdateReady = true;
    fireEvent(window, new Event(UPDATE_READY_EVENT));
    expect(screen.getByRole('status')).toBeInTheDocument();
    fireEvent.click(screen.getByText('나중에'));
    expect(screen.queryByRole('status')).toBeNull();
  });

  it('이미 새 판이 와 있으면 처음부터 뜨고, 도움말이 펼쳐진다', () => {
    window.vhkUpdateReady = true;
    renderBanner();
    expect(screen.getByText('지금 새로고침')).toBeInTheDocument();
    fireEvent.click(screen.getByText('새로고침이 안 되나요?'));
    expect(screen.getByText(/완전히 닫았다가/)).toBeInTheDocument();
  });
});
