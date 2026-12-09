import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { DocentChapter } from '../lib/chapters';
import { DICTIONARY } from '@/shared/i18n/dictionary';
import { resetManifestCache } from '../lib/audio-files';
import { DocentPlayer } from './DocentPlayer';

/**
 * 미리 만든 음성 파일 경로(지시서 11호 ②-2). 자리 주소가 있을 때만 이 길로 간다 —
 * 자리 주소가 비었을 때 예전과 똑같은지는 `DocentPlayer.test.tsx` 전체가 그대로 지킨다.
 */
vi.mock('@/shared/config/env', () => ({
  env: { docentAudioBase: 'https://audio.test/base/', supabaseUrl: 'x', supabaseAnonKey: 'x' },
}));
vi.mock('@/shared/i18n/use-settings', () => ({
  useSettings: () => ({
    language: 'ko' as const,
    t: (key: keyof typeof DICTIONARY) => DICTIONARY[key].ko,
  }),
}));

class FakeUtterance {
  text: string;
  lang = '';
  rate = 1;
  onend: (() => void) | null = null;
  onerror: (() => void) | null = null;
  constructor(text: string) {
    this.text = text;
  }
}
const speech = { speak: vi.fn(), cancel: vi.fn(), pause: vi.fn(), resume: vi.fn() };

const MADE = '2026-12-08T08:00:00Z';
const fetchMock = vi.fn();
let playMock: ReturnType<typeof vi.fn>;

function manifest(files: Record<string, string>) {
  fetchMock.mockResolvedValue({ ok: true, json: async () => ({ files }) });
}

const chapter = (id: string, title: string, updatedAt = '2026-12-01T00:00:00Z'): DocentChapter => ({
  id,
  title,
  narration: `${title} 본문`,
  location: null,
  lookFor: null,
  audio: { scriptId: `sid-${id}`, language: 'ko', updatedAt },
});

beforeEach(() => {
  resetManifestCache();
  vi.stubGlobal('speechSynthesis', speech);
  vi.stubGlobal('SpeechSynthesisUtterance', FakeUtterance);
  vi.stubGlobal('fetch', fetchMock);
  playMock = vi.fn().mockResolvedValue(undefined);
  vi.spyOn(HTMLMediaElement.prototype, 'play').mockImplementation(playMock);
  vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {});
  (window as unknown as { __qaTts?: unknown[] }).__qaTts = [];
});

afterEach(() => {
  // 흉내 낸 play/pause 를 되돌리기 전에 화면을 내려야 정리 중의 pause() 가 jsdom 에 닿지 않는다
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  vi.clearAllMocks();
  delete (window as unknown as { __qaTts?: unknown[] }).__qaTts;
});

/** 목록을 받아 «AI 음성» 표시가 뜰 때까지 기다린다 */
async function renderReady(chapters: DocentChapter[]) {
  render(<DocentPlayer chapters={chapters} language="ko" />);
  await waitFor(() => expect(fetchMock).toHaveBeenCalled());
  await act(async () => {});
}

describe('DocentPlayer — 미리 만든 음성 파일', () => {
  it('목록에 있고 원고가 옛것이 아니면 파일을 튼다 — 내장 음성은 부르지 않고 «AI 음성»을 밝힌다', async () => {
    manifest({ 'sid-intro': MADE, 'sid-p1': MADE });
    await renderReady([chapter('intro', '여는 말'), chapter('p1', '기념상')]);
    expect(fetchMock).toHaveBeenCalledWith('https://audio.test/base/ko-f1/manifest.json');
    expect(screen.getByText('AI 음성')).toBeInTheDocument();

    fireEvent.click(screen.getByText('기념상'));
    expect(playMock).toHaveBeenCalledTimes(1);
    const audio = playMock.mock.contexts[0] as HTMLAudioElement;
    expect(audio.src).toBe('https://audio.test/base/ko-f1/sid-p1.m4a');
    expect(speech.speak).not.toHaveBeenCalled();
    // QA 가 소리 없이 «재생됨»을 확인하는 기록도 남는다
    expect((window as unknown as { __qaTts: { file: string }[] }).__qaTts[0]?.file).toBe(
      'https://audio.test/base/ko-f1/sid-p1.m4a',
    );
  });

  it('파일이 끝나면 다음 챕터 파일로 넘어간다', async () => {
    manifest({ 'sid-intro': MADE, 'sid-p1': MADE });
    await renderReady([chapter('intro', '여는 말'), chapter('p1', '기념상')]);
    fireEvent.click(screen.getByText('여는 말'));
    const audio = playMock.mock.contexts[0] as HTMLAudioElement;
    act(() => audio.onended?.(new Event('ended')));
    expect(playMock).toHaveBeenCalledTimes(2);
    expect(audio.src).toBe('https://audio.test/base/ko-f1/sid-p1.m4a');
  });

  it('원고가 음성보다 나중에 고쳐졌으면 그 편만 내장 음성으로 읽는다', async () => {
    manifest({ 'sid-intro': MADE });
    await renderReady([chapter('intro', '여는 말', '2026-12-09T00:00:00Z')]);
    expect(screen.queryByText('AI 음성')).not.toBeInTheDocument();
    fireEvent.click(screen.getByText('여는 말'));
    expect(playMock).not.toHaveBeenCalled();
    expect(speech.speak).toHaveBeenCalledTimes(1);
  });

  it('목록에 없는 편은 파일을 요청하지 않고 바로 내장 음성 — 일부러 404 를 만들지 않는다', async () => {
    manifest({ 'sid-other': MADE });
    await renderReady([chapter('intro', '여는 말')]);
    fireEvent.click(screen.getByText('여는 말'));
    expect(playMock).not.toHaveBeenCalled();
    expect(speech.speak).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledTimes(1); // 목록 한 번뿐
  });

  it('파일을 못 틀면(끊김·형식) 같은 챕터를 내장 음성으로 읽는다', async () => {
    manifest({ 'sid-intro': MADE });
    playMock.mockRejectedValue(Object.assign(new Error('x'), { name: 'NotSupportedError' }));
    await renderReady([chapter('intro', '여는 말')]);
    fireEvent.click(screen.getByText('여는 말'));
    await act(async () => {});
    expect(speech.speak).toHaveBeenCalledTimes(1);
    expect((speech.speak.mock.calls[0]?.[0] as FakeUtterance).text).toBe('여는 말 본문');
  });

  it('목록을 못 받으면 전부 예전처럼 내장 음성', async () => {
    fetchMock.mockResolvedValue({ ok: false, json: async () => ({}) });
    await renderReady([chapter('intro', '여는 말')]);
    expect(screen.queryByText('AI 음성')).not.toBeInTheDocument();
    fireEvent.click(screen.getByText('여는 말'));
    expect(playMock).not.toHaveBeenCalled();
    expect(speech.speak).toHaveBeenCalledTimes(1);
  });

  it('내장 음성이 없는 브라우저(카카오톡 인앱 등)에서도 파일이 있으면 재생 단추가 생기고 들린다', async () => {
    vi.stubGlobal('speechSynthesis', undefined);
    vi.stubGlobal('SpeechSynthesisUtterance', undefined);
    manifest({ 'sid-intro': MADE });
    await renderReady([chapter('intro', '여는 말')]);
    expect(screen.getByRole('button', { name: DICTIONARY.docentPlay.ko })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: DICTIONARY.docentPlay.ko }));
    expect(playMock).toHaveBeenCalledTimes(1);
  });

  it('속도를 바꾸면 파일은 처음부터 다시 틀지 않고 그 자리에서 빠르기만 바꾼다', async () => {
    manifest({ 'sid-intro': MADE });
    await renderReady([chapter('intro', '여는 말')]);
    fireEvent.click(screen.getByText('여는 말'));
    const audio = playMock.mock.contexts[0] as HTMLAudioElement;
    expect(audio.playbackRate).toBeCloseTo(1);
    fireEvent.click(screen.getByRole('button', { name: /재생 속도|속도/ }));
    expect(playMock).toHaveBeenCalledTimes(1);
    expect(audio.playbackRate).toBeCloseTo(1.15 / 0.95);
  });
});
