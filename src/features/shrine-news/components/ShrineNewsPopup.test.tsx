import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { ShrineNews } from '../api/shrine-news.repository';
import { ShrineNewsPopup } from './ShrineNewsPopup';

const item = (over: Partial<ShrineNews>): ShrineNews => ({
  id: over.title ?? 'x',
  kind: 'news',
  title: '남양성모마리아성당, 대성전 승격',
  summary: '교황청이 남양성모마리아성당에 대성전 칭호를 부여했다.',
  sourceName: '한국천주교주교회의',
  sourceUrl: 'https://cbck.or.kr/Notice/20262558',
  publishedOn: '2026-12-01',
  eventStart: null,
  eventEnd: null,
  siteId: null,
  ...over,
});

describe('ShrineNewsPopup', () => {
  it('두 장(새 소식·일정)을 보여 주고, 제목은 원문 링크, 맨 아래에 참고한 곳', () => {
    render(
      <ShrineNewsPopup
        isOpen
        onClose={vi.fn()}
        news={[item({})]}
        schedule={[
          item({
            kind: 'schedule',
            title: '북수동성당 가톨릭 문화예술 즐기기',
            sourceName: '수원화성순교성지 북수동성당',
            sourceUrl: 'https://suwons.net/p/6109',
            eventStart: '2026-12-15',
            eventEnd: '2026-12-24',
          }),
        ]}
      />,
    );
    expect(screen.getByRole('tab', { name: /새로 올라온 소식/ })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /눈여겨볼 일정/ })).toBeInTheDocument();
    const link = screen.getByRole('link', { name: /남양성모마리아성당/ });
    expect(link).toHaveAttribute('href', 'https://cbck.or.kr/Notice/20262558');
    expect(link).toHaveAttribute('target', '_blank');
    expect(screen.getByText(/12월 15일~24일/)).toBeInTheDocument();
    expect(screen.getByText('참고한 곳')).toBeInTheDocument();
    expect(
      screen.getByText(/수원화성순교성지 북수동성당$/, { selector: 'span' }),
    ).toBeInTheDocument();
  });

  it('소식이 하나도 없으면 아무것도 띄우지 않는다', () => {
    render(<ShrineNewsPopup isOpen onClose={vi.fn()} news={[]} schedule={[]} />);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});
