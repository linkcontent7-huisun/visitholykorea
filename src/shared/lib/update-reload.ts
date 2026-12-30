/**
 * 새 판이 왔을 때 **화면을 옮길 때만** 새로고침한다 (2026-11-22).
 *
 * 예전에는 새 서비스워커가 페이지를 넘겨받는 순간(controllerchange, index.html) 바로 새로고침했다.
 * 배포가 잦은 날에는 순례자가 기록 칸·장소 칸에 사진을 고르던 도중에 화면이 통째로 다시 열려
 * 쓰던 것이 사라졌다 — 사장님 「사진 1장 넣으니 바로 다음으로 넘어간다」(시험 계정으로 재현:
 * 「새 장소 기록하기」에서 사진을 고른 직후 navigation type 이 reload 로 바뀌고 칸이 사라짐).
 * 지금은 index.html 이 `window.vhkUpdateReady = true` 만 표시하고, 다음 화면 이동 때 여기서 새로고침한다.
 */
declare global {
  interface Window {
    vhkUpdateReady?: boolean;
  }
}

/** index.html 이 새 판을 알릴 때 window 로 보내는 신호 — 안내 배너가 이걸 듣는다(2026-12-20) */
export const UPDATE_READY_EVENT = 'vhk-update-ready';

/** 안내 배너의 「지금 새로고침」 — 사용자가 직접 눌렀을 때만 쓴다 */
export function reloadNow(win: Window = window): void {
  win.vhkUpdateReady = false;
  win.location.reload();
}

/** 새 판이 기다리고 있으면 새로고침하고 true. 아니면 false */
export function reloadIfUpdateReady(win: Window = window): boolean {
  if (!win.vhkUpdateReady) return false;
  win.vhkUpdateReady = false;
  win.location.reload();
  return true;
}

/** 막 열었을 때·다시 돌아왔을 때 이 시간 안에 새 판이 오면 저절로 바꾼다 */
export const QUIET_RELOAD_WINDOW_MS = 15 * 1000;

/**
 * 막 연 화면이면 새 판이 오자마자 저절로 새로고침한다 (2026-12-30).
 *
 * 배포 뒤 처음 연 화면은 서비스워커가 저장해 둔 **옛 판**이다. 몇 초 뒤 새 판이 내려와도 위의 규칙대로
 * 「화면을 옮길 때」까지 기다리니, 홈만 보고 닫는 사람은 그 방문 내내 옛 화면을 본다 — 사장님이 폰에서
 * 「배포했는데 그대로」라고 했다(12/30 홈 카드 그림, 재현: 배포 뒤 첫 열기 = 옛 그림 + 안내 배너).
 * 그래서 **열거나 다시 돌아온 뒤 15초 안**이고 **그동안 아무것도 누르거나 적지 않았으면** 바로 새로고침한다.
 * 한 번이라도 누르거나 적었으면 예전처럼 안내 배너와 「다음 화면 이동 때」에 맡긴다(11-22 결정 그대로).
 */
export function createQuietReloader(
  win: Window = window,
  doc: Document = document,
  now: () => number = Date.now,
  windowMs = QUIET_RELOAD_WINDOW_MS,
) {
  let quietSince = now();
  let touched = false;
  const onTouch = () => {
    touched = true;
  };
  const events = ['pointerdown', 'keydown', 'input', 'change'] as const;
  for (const e of events) doc.addEventListener(e, onTouch, true);

  /** 지금 조용히 바꿔도 되면 새로고침하고 true */
  const tryReload = (): boolean => {
    if (touched || now() - quietSince > windowMs) return false;
    return reloadIfUpdateReady(win);
  };
  const onVisible = () => {
    if (doc.visibilityState !== 'visible') return;
    quietSince = now();
    touched = false;
    tryReload();
  };
  doc.addEventListener('visibilitychange', onVisible);
  win.addEventListener(UPDATE_READY_EVENT, tryReload);

  return {
    tryReload,
    stop: () => {
      for (const e of events) doc.removeEventListener(e, onTouch, true);
      doc.removeEventListener('visibilitychange', onVisible);
      win.removeEventListener(UPDATE_READY_EVENT, tryReload);
    },
  };
}
