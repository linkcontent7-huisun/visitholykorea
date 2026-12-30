import { describe, expect, it, vi } from 'vitest';
import { reloadIfUpdateReady } from './update-reload';

const fakeWindow = (ready: boolean) => {
  const reload = vi.fn();
  return { win: { vhkUpdateReady: ready, location: { reload } } as unknown as Window, reload };
};

describe('새 판은 화면을 옮길 때만 반영', () => {
  it('새 판이 없으면 새로고침하지 않는다', () => {
    const { win, reload } = fakeWindow(false);
    expect(reloadIfUpdateReady(win)).toBe(false);
    expect(reload).not.toHaveBeenCalled();
  });
  it('새 판이 있으면 한 번만 새로고침한다', () => {
    const { win, reload } = fakeWindow(true);
    expect(reloadIfUpdateReady(win)).toBe(true);
    expect(reloadIfUpdateReady(win)).toBe(false);
    expect(reload).toHaveBeenCalledTimes(1);
  });
});

describe('안내 배너의 「지금 새로고침」', () => {
  it('누르면 표시를 끄고 바로 새로고침한다', async () => {
    const { reloadNow } = await import('./update-reload');
    const { win, reload } = fakeWindow(true);
    reloadNow(win);
    expect(reload).toHaveBeenCalledTimes(1);
    expect((win as Window).vhkUpdateReady).toBe(false);
  });
});

describe('막 연 화면은 새 판이 오면 저절로 바꾼다 (2026-12-30)', () => {
  const setup = async (ready = false) => {
    const { createQuietReloader, UPDATE_READY_EVENT } = await import('./update-reload');
    const reload = vi.fn();
    const winTarget = new EventTarget();
    const win = Object.assign(winTarget, {
      vhkUpdateReady: ready,
      location: { reload },
    }) as unknown as Window;
    const doc = Object.assign(new EventTarget(), {
      visibilityState: 'visible',
    }) as unknown as Document;
    let t = 0;
    const q = createQuietReloader(win, doc, () => t, 15000);
    const arrive = () => {
      (win as Window).vhkUpdateReady = true;
      win.dispatchEvent(new Event(UPDATE_READY_EVENT));
    };
    return { q, win, doc, reload, arrive, tick: (ms: number) => (t += ms) };
  };

  it('열고 15초 안에 새 판이 오고 아무것도 안 눌렀으면 새로고침한다', async () => {
    const { reload, arrive, tick } = await setup();
    tick(4000);
    arrive();
    expect(reload).toHaveBeenCalledTimes(1);
  });
  it('그 사이 화면을 눌렀거나 적었으면 새로고침하지 않는다(쓰던 것 보호)', async () => {
    const { reload, arrive, doc } = await setup();
    doc.dispatchEvent(new Event('input'));
    arrive();
    expect(reload).not.toHaveBeenCalled();
  });
  it('15초가 지나서 오면 예전처럼 기다린다', async () => {
    const { reload, arrive, tick } = await setup();
    tick(20000);
    arrive();
    expect(reload).not.toHaveBeenCalled();
  });
  it('다시 돌아오면 15초가 새로 시작되고, 기다리던 새 판이 있으면 바로 바꾼다', async () => {
    const { reload, arrive, tick, doc } = await setup();
    doc.dispatchEvent(new Event('pointerdown'));
    tick(60000);
    arrive();
    expect(reload).not.toHaveBeenCalled();
    doc.dispatchEvent(new Event('visibilitychange'));
    expect(reload).toHaveBeenCalledTimes(1);
  });
  it('새 판이 없으면 아무 일도 없다', async () => {
    const { q, reload } = await setup(false);
    expect(q.tryReload()).toBe(false);
    expect(reload).not.toHaveBeenCalled();
  });
});
