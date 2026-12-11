import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DICTIONARY, type Language, type TranslationKey } from '@/shared/i18n/dictionary';
import type { DirectoryEntry } from '../api/directory.repository';
import { DirectoryEntryCard } from './DirectoryEntryCard';

const fetchDirectoryTranslation = vi.fn();
vi.mock('../api/directory.repository', () => ({
  fetchDirectoryTranslation: (...a: unknown[]) => fetchDirectoryTranslation(...a),
  fetchNearbyDirectory: vi.fn(),
  searchDirectory: vi.fn(),
}));

let language: Language = 'es';
vi.mock('@/shared/i18n/use-settings', () => ({
  useSettings: () => ({ language, t: (k: TranslationKey) => DICTIONARY[k][language] }),
}));

const ENTRY: DirectoryEntry = {
  id: 'dir-1',
  name: '약현',
  category: '본당',
  diocese: '서울',
  phone: null,
  address: '서울 중구',
  lat: null,
  lng: null,
  nameRomanized: 'Yakhyeon',
  addressRomanized: 'Jung-gu, Seoul',
  details: {
    description: '한국 최초의 서양식 성당',
    massTimes: '주일 10:00',
    patron: null,
    foundedOn: null,
    homepage: null,
  },
};

function renderCard() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const wrap = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={qc}>{children}</QueryClientProvider>
  );
  return render(<DirectoryEntryCard entry={ENTRY} showDirections={false} />, { wrapper: wrap });
}

/** 본당 안내 번역 (2026-12-11): 펼치면 고른 언어 번역, 없으면 한국어 원문 */
describe('DirectoryEntryCard 번역', () => {
  beforeEach(() => {
    fetchDirectoryTranslation.mockReset();
    language = 'es';
  });

  it('스페인어: 펼칠 때만 es→en 순으로 받아 번역을 보인다', async () => {
    fetchDirectoryTranslation.mockResolvedValue({
      description: 'La primera iglesia de estilo occidental de Corea',
      massTimes: null,
      patron: null,
    });
    renderCard();
    expect(fetchDirectoryTranslation).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: DICTIONARY.directoryDetailsToggle.es }));
    await waitFor(() =>
      expect(screen.getByText('La primera iglesia de estilo occidental de Corea')).toBeTruthy(),
    );
    expect(fetchDirectoryTranslation).toHaveBeenCalledWith('dir-1', ['es', 'en']);
    // 미사 시간 번역이 없으면 한국어 원문
    expect(screen.getByText('주일 10:00')).toBeTruthy();
  });

  it('표가 아직 없거나 번역이 없으면(null) 한국어 원문 그대로', async () => {
    fetchDirectoryTranslation.mockResolvedValue(null);
    renderCard();
    fireEvent.click(screen.getByRole('button', { name: DICTIONARY.directoryDetailsToggle.es }));
    await waitFor(() => expect(fetchDirectoryTranslation).toHaveBeenCalled());
    expect(screen.getByText('한국 최초의 서양식 성당')).toBeTruthy();
  });

  it('한국어 화면은 번역을 부르지 않는다', () => {
    language = 'ko';
    renderCard();
    fireEvent.click(screen.getByRole('button', { name: DICTIONARY.directoryDetailsToggle.ko }));
    expect(fetchDirectoryTranslation).not.toHaveBeenCalled();
    expect(screen.getByText('한국 최초의 서양식 성당')).toBeTruthy();
  });
});
