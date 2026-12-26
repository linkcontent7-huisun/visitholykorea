import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { paths } from '@/app/routes/paths';
import { DICTIONARY } from '@/shared/i18n/dictionary';
import { TopNav } from './TopNav';

/**
 * 지킴이 시험 — PC 상단의 「기록」 단추는 로그인과 상관없이 늘 있어야 한다.
 * 2026-12-26 사장님 지적: 폰 하단 탭엔 늘 보이는 「기록」이 PC 에선 로그인 전에 숨어 있었다
 * (`session &&` 조건). 하단 탭은 PC 에서 스스로 숨으므로(`lg:hidden`) PC 로 처음 온 사람은
 * 기록 단추를 아예 못 봤다. 보호 목록: docs/40-knowledge/보호-목록.md
 */

vi.mock('@/shared/i18n/use-settings', () => ({
  useSettings: () => ({
    language: 'ko',
    t: (key: string) => (DICTIONARY as Record<string, Record<string, string>>)[key]?.ko ?? key,
  }),
}));

const session = { current: null as { user: { id: string } } | null };
vi.mock('@/features/auth/hooks/use-session', () => ({
  useSession: () => ({ session: session.current, isLoading: false }),
}));

// 헤더 안의 다른 부품(미카엘 시트·글자 크기·언어)은 이 시험과 무관하다
vi.mock('@/features/ai-guide/components/AiGuideSheet', () => ({ AiGuideSheet: () => null }));
vi.mock('@/shared/i18n/LanguagePicker', () => ({ LanguagePicker: () => null }));
vi.mock('@/shared/i18n/TextSizePicker', () => ({ TextSizePicker: () => null }));

function renderNav(at: string = paths.search) {
  return render(
    <MemoryRouter initialEntries={[at]}>
      <TopNav />
    </MemoryRouter>,
  );
}

beforeEach(() => {
  session.current = null;
});

describe('TopNav 「기록」 단추', () => {
  it('로그인 전에도 보이고 기록 화면으로 간다', () => {
    const { container } = renderNav();
    const records = container.querySelector('#topnav-records');
    expect(records).not.toBeNull();
    expect(records?.getAttribute('href')).toBe(paths.records);
    expect(records?.textContent).toContain(DICTIONARY.record.ko);
    // 로그인 전이면 로그인 단추도 같이 있다
    expect(container.querySelector('#topnav-login')).not.toBeNull();
  });

  it('로그인 뒤에도 보이고, 로그인 단추는 사라진다', () => {
    session.current = { user: { id: 'u1' } };
    const { container } = renderNav();
    expect(container.querySelector('#topnav-records')).not.toBeNull();
    expect(container.querySelector('#topnav-login')).toBeNull();
    expect(screen.getByText(DICTIONARY.record.ko)).toBeTruthy();
  });

  // 2026-12-26: 폰의 솟은 둥근 단추처럼 — 평소엔 흰 바탕 + 남색 테두리, 기록 화면에선 남색 채움
  it('기록 화면에서만 남색으로 채운다', () => {
    const outside = renderNav(paths.search).container.querySelector('#topnav-records > span');
    expect(outside?.className).toContain('bg-white');
    expect(outside?.className).toContain('rounded-full');
    const inside = renderNav(paths.records).container.querySelectorAll('#topnav-records > span');
    expect(inside[inside.length - 1]?.className).toContain('bg-brand-blue');
  });

  // 2026-12-26 «로그인도 바꿔»: 로그인은 테두리 단추 — 남색 채움이면 «기록»이 덜 돋보인다
  it('로그인 단추는 남색으로 채우지 않는다', () => {
    const login = renderNav(paths.search).container.querySelector('#topnav-login');
    expect(login?.className).toContain('border-brand-blue');
    expect(login?.className).not.toContain('bg-brand-blue');
  });
});
