import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DICTIONARY } from '@/shared/i18n/dictionary';
import RecordDetailPage from './RecordDetailPage';

/** /records/:stampId — 목록→상세→수정·삭제 흐름. DB 훅은 모킹하고, 화면 변화만 본다. */

const ko = (key: string) => (DICTIONARY as Record<string, Record<string, string>>)[key]?.ko ?? key;
vi.mock('@/shared/i18n/use-settings', () => ({
  useSettings: () => ({ language: 'ko', t: ko }),
}));

const updateAsync = vi.fn();
const removeAsync = vi.fn();
const state = {
  stamp: null as null | Record<string, unknown>,
  isLoading: false,
  isError: false,
  updateResult: { success: true } as { success: boolean },
  removeResult: { success: true } as { success: boolean },
};
vi.mock('@/features/passport/hooks/use-stamps', () => ({
  useMyStampById: () => ({
    data: state.stamp,
    isLoading: state.isLoading,
    isError: state.isError,
    refetch: vi.fn(),
  }),
  useUpdateStamp: () => ({
    mutateAsync: async (i: unknown) => {
      updateAsync(i);
      return state.updateResult;
    },
    isPending: false,
  }),
  useDeleteStamp: () => ({
    mutateAsync: async (i: unknown) => {
      removeAsync(i);
      return state.removeResult;
    },
    isPending: false,
  }),
}));
vi.mock('@/features/passport/api/stamps.repository', () => ({
  isVisitedOnAvailable: () => false,
}));

const stamp = {
  stampId: 's-1',
  siteId: 'site-1',
  siteName: '명동대성당',
  diocese: null,
  category: null,
  visitedAt: '2026-11-02T00:00:00Z',
  visitedOn: null,
  note: '다시 오고 싶다',
  crowdLevel: null,
  photos: [],
};

const renderAt = (id = 's-1') =>
  render(
    <MemoryRouter initialEntries={[`/records/${id}`]}>
      <Routes>
        <Route path="/records/:stampId" element={<RecordDetailPage />} />
        <Route path="/records" element={<div>기록 목록 화면</div>} />
      </Routes>
    </MemoryRouter>,
  );

beforeEach(() => {
  vi.clearAllMocks();
  state.stamp = stamp;
  state.isLoading = false;
  state.isError = false;
  state.updateResult = { success: true };
  state.removeResult = { success: true };
});

describe('RecordDetailPage', () => {
  it('주소의 기록을 보여 준다', () => {
    renderAt();
    expect(screen.getByRole('heading', { name: '명동대성당' })).toBeTruthy();
    expect(screen.getByText('다시 오고 싶다')).toBeTruthy();
  });

  it('없는 기록이면 «찾을 수 없어요» 빈 상태', () => {
    state.stamp = null;
    renderAt('nope');
    expect(screen.getByText(ko('recordNotFoundTitle'))).toBeTruthy();
  });

  it('조회 실패면 오류 문구와 다시 시도', () => {
    state.isError = true;
    renderAt();
    expect(screen.getByRole('alert').textContent).toContain(ko('recordsLoadFailed'));
    expect(screen.getByRole('button', { name: ko('retry') })).toBeTruthy();
  });

  it('수정: 저장하면 값이 보이는 화면으로 돌아가고, 빈 값은 요청 없이 안내', async () => {
    renderAt();
    fireEvent.click(screen.getByRole('button', { name: ko('recordsEdit') }));
    const input = screen.getByLabelText(ko('recordsMemo'));
    fireEvent.change(input, { target: { value: '   ' } });
    fireEvent.click(screen.getByRole('button', { name: ko('recordsSave') }));
    await waitFor(() => expect(screen.getByRole('alert').textContent).toBe(ko('noteRequired')));
    expect(updateAsync).not.toHaveBeenCalled();

    fireEvent.change(input, { target: { value: '  새 한 줄  ' } });
    expect(screen.queryByRole('alert')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: ko('recordsSave') }));
    await waitFor(() => expect(updateAsync).toHaveBeenCalledTimes(1));
    expect(updateAsync.mock.calls[0]![0]).toMatchObject({ stampId: 's-1', note: '새 한 줄' });
    await waitFor(() => expect(screen.queryByLabelText(ko('recordsMemo'))).toBeNull());
  });

  it('수정 저장이 실패하면 성공처럼 닫히지 않고 실패 문구가 남는다', async () => {
    state.updateResult = { success: false };
    renderAt();
    fireEvent.click(screen.getByRole('button', { name: ko('recordsEdit') }));
    fireEvent.change(screen.getByLabelText(ko('recordsMemo')), { target: { value: '바꿈' } });
    fireEvent.click(screen.getByRole('button', { name: ko('recordsSave') }));
    await waitFor(() =>
      expect(screen.getByRole('alert').textContent).toBe(ko('recordsSaveFailed')),
    );
    expect(screen.getByLabelText(ko('recordsMemo'))).toBeTruthy();
  });

  it('삭제: 확인하면 지우고 목록으로 이동, 취소하면 아무 일도 없다', async () => {
    const confirm = vi.spyOn(window, 'confirm');
    confirm.mockReturnValueOnce(false);
    renderAt();
    fireEvent.click(screen.getByRole('button', { name: ko('recordsDelete') }));
    expect(removeAsync).not.toHaveBeenCalled();

    confirm.mockReturnValueOnce(true);
    fireEvent.click(screen.getByRole('button', { name: ko('recordsDelete') }));
    await waitFor(() => expect(removeAsync).toHaveBeenCalledWith('s-1'));
    await waitFor(() => expect(screen.getByText('기록 목록 화면')).toBeTruthy());
  });

  it('삭제가 실패하면 목록으로 가지 않고 실패 문구', async () => {
    state.removeResult = { success: false };
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    renderAt();
    fireEvent.click(screen.getByRole('button', { name: ko('recordsDelete') }));
    await waitFor(() =>
      expect(screen.getByRole('alert').textContent).toBe(ko('recordsSaveFailed')),
    );
    expect(screen.queryByText('기록 목록 화면')).toBeNull();
  });
});
