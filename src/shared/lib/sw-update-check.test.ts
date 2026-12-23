import { afterEach, describe, expect, it, vi } from 'vitest';
import { startUpdateChecks } from './sw-update-check';

function setup(visible = true) {
  const update = vi.fn().mockResolvedValue(undefined);
  const nav = {
    serviceWorker: { getRegistration: vi.fn().mockResolvedValue({ update }) },
  } as unknown as Navigator;
  let vis = visible ? 'visible' : 'hidden';
  const listeners: Array<() => void> = [];
  const doc = {
    get visibilityState() {
      return vis;
    },
    addEventListener: (_: string, f: () => void) => listeners.push(f),
    removeEventListener: vi.fn(),
  } as unknown as Document;
  return { nav, doc, update, show: () => ((vis = 'visible'), listeners.forEach((f) => f())) };
}

describe('앱이 켜져 있는 동안 새 판 확인', () => {
  afterEach(() => vi.useRealTimers());

  it('한 시간마다 서비스워커에 새 판을 묻는다', async () => {
    vi.useFakeTimers();
    const { nav, doc, update } = setup();
    const stop = startUpdateChecks(3600_000, { win: window, doc, nav });
    await vi.advanceTimersByTimeAsync(3600_000);
    expect(update).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(3600_000);
    expect(update).toHaveBeenCalledTimes(2);
    stop();
    await vi.advanceTimersByTimeAsync(7200_000);
    expect(update).toHaveBeenCalledTimes(2);
  });

  it('한 시간이 안 지났으면 다시 보여도 묻지 않는다', async () => {
    let t = 0;
    const { nav, doc, update, show } = setup();
    startUpdateChecks(3600_000, { win: window, doc, nav, now: () => t });
    t = 60_000;
    show();
    await Promise.resolve();
    expect(update).not.toHaveBeenCalled();
    t = 3600_000 + 1;
    show();
    await vi.waitFor(() => expect(update).toHaveBeenCalledTimes(1));
  });

  it('서비스워커를 못 쓰는 환경에서는 아무것도 하지 않는다', () => {
    const stop = startUpdateChecks(1000, { nav: {} as Navigator });
    expect(() => stop()).not.toThrow();
  });
});
