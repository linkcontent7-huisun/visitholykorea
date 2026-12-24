import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { SettingsProvider } from '@/shared/i18n/SettingsProvider';
import { RouteStopsMap } from './RouteStopsMap';

describe('RouteStopsMap', () => {
  it('좌표가 있는 성지에 순서대로 번호를 달고 선으로 잇는다', () => {
    const { container } = render(
      <SettingsProvider>
        <RouteStopsMap
          stops={[
            { id: 'a', name: 'A', lat: 37.5, lng: 127.0 },
            { id: 'b', name: 'B', lat: null, lng: null },
            { id: 'c', name: 'C', lat: 36.5, lng: 127.5 },
          ]}
        />
      </SettingsProvider>,
    );
    // 좌표 없는 2번은 빠지되, 번호는 코스 순서(1, 3)를 그대로 쓴다
    expect([...container.querySelectorAll('g[data-stop]')].map((g) => g.textContent)).toEqual([
      '1',
      '3',
    ]);
    expect(container.querySelectorAll('polyline').length).toBe(2);
  });
  it('찍을 좌표가 하나도 없으면 아무것도 그리지 않는다', () => {
    render(
      <SettingsProvider>
        <RouteStopsMap stops={[{ id: 'a', name: 'A', lat: null, lng: null }]} />
      </SettingsProvider>,
    );
    expect(screen.queryByTestId('route-stops-map')).toBeNull();
  });
});
