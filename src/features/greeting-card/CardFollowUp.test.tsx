import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { paths } from '@/app/routes/paths';
import { DICTIONARY } from '@/shared/i18n/dictionary';
import { CardFollowUp } from './CardFollowUp';

/**
 * 지킴이 시험 — 카드 다음 «소식 받기»는 법이 정한 사전 동의 모양을 지킨다(2026-12-27).
 * ① 동의 칸은 처음에 비어 있다(미리 체크하면 동의가 아니다) ② 체크해야 신청 단추가 눌린다
 * ③ 그때 화면에 보인 동의 문구를 그대로 서버에 남긴다 ④ SQL 적용 전(준비 안 됨)에는 칸을 아예 안 띄운다
 * ⑤ 수신 거부 화면으로 가는 길이 늘 있다. 보호 목록: docs/40-knowledge/보호-목록.md
 */

const rpc = vi.fn();
vi.mock('@/shared/api/supabase', () => ({
  supabase: { rpc: (...a: unknown[]) => rpc(...a) },
}));
const session = { current: null as { user: { id: string } } | null };
vi.mock('@/features/auth/hooks/use-session', () => ({
  useSession: () => ({ session: session.current, isLoading: false }),
}));

function setReady(ready: boolean) {
  rpc.mockImplementation((fn: string) => {
    if (fn === 'news_signup_ready') return Promise.resolve({ data: ready, error: null });
    if (fn === 'subscribe_news')
      return Promise.resolve({ data: '2027-01-01T00:00:00+09:00', error: null });
    return Promise.resolve({ data: null, error: null });
  });
}

function renderIt(lang: 'ko' | 'en' = 'ko') {
  return render(
    <MemoryRouter>
      <CardFollowUp lang={lang} source="newyear" />
    </MemoryRouter>,
  );
}

beforeEach(() => {
  rpc.mockReset();
  session.current = null;
});

describe('카드 다음 — 가입·소식 받기', () => {
  it('동의 칸은 비어 있고, 체크해야 신청할 수 있으며, 보인 문구를 그대로 남긴다', async () => {
    setReady(true);
    renderIt();
    const box = await screen.findByRole('checkbox');
    expect((box as HTMLInputElement).checked).toBe(false);
    const submit = screen.getByRole('button', { name: DICTIONARY.newsSubmit.ko });
    fireEvent.change(screen.getByLabelText(DICTIONARY.newsEmailLabel.ko), {
      target: { value: 'pilgrim@example.com' },
    });
    expect((submit as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(box);
    expect((submit as HTMLButtonElement).disabled).toBe(false);
    fireEvent.click(submit);
    await waitFor(() =>
      expect(rpc).toHaveBeenCalledWith('subscribe_news', {
        p_email: 'pilgrim@example.com',
        p_language: 'ko',
        p_source: 'newyear',
        p_consent: true,
        p_consent_text: DICTIONARY.newsConsent.ko,
      }),
    );
    expect(await screen.findByRole('status')).toHaveTextContent('visitholykorea@gmail.com');
  });

  it('SQL 적용 전(준비 안 됨)에는 소식 칸을 띄우지 않고 가입 단추만 보인다', async () => {
    setReady(false);
    renderIt();
    const join = await screen.findByRole('link', {
      name: new RegExp(DICTIONARY.cardFollowJoin.ko),
    });
    expect(join.getAttribute('href')).toBe(paths.signup);
    await waitFor(() => expect(rpc).toHaveBeenCalledWith('news_signup_ready'));
    expect(screen.queryByRole('checkbox')).toBeNull();
  });

  it('수신 거부 화면으로 가는 길이 있고, 로그인한 사람에게는 가입 단추가 없다', async () => {
    setReady(true);
    session.current = { user: { id: 'u1' } };
    renderIt('en');
    const stop = await screen.findByRole('link', { name: DICTIONARY.newsStopLink.en });
    expect(stop.getAttribute('href')).toBe(paths.newsUnsubscribe);
    expect(
      screen.queryByRole('link', { name: new RegExp(DICTIONARY.cardFollowJoin.en) }),
    ).toBeNull();
  });
});
