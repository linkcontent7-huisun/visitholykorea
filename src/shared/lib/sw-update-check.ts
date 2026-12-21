/**
 * 앱이 켜져 있는 동안 새 판이 있는지 주기적으로 묻는다 (2026-12-20).
 *
 * 서비스워커는 브라우저가 알아서 한 번 확인하지만, 앱을 홈 화면에서 열어 둔 채 며칠 두면
 * 확인이 오래 안 일어난다. 그래서 (1) 한 시간마다 (2) 앱이 다시 눈에 보일 때 한 시간이 지났으면
 * `registration.update()` 로 묻는다. 새 판이 있으면 서비스워커가 받아 활성화하고,
 * index.html 이 `vhkUpdateReady` 로 알려 안내 배너가 뜬다.
 */
export const UPDATE_CHECK_INTERVAL_MS = 60 * 60 * 1000;

interface Deps {
  win?: Window;
  doc?: Document;
  nav?: Navigator;
  now?: () => number;
}

/** 확인을 시작하고, 멈추는 함수를 돌려준다. 서비스워커를 못 쓰는 환경이면 아무것도 안 한다 */
export function startUpdateChecks(
  intervalMs = UPDATE_CHECK_INTERVAL_MS,
  { win = window, doc = document, nav = navigator, now = Date.now }: Deps = {},
): () => void {
  if (!('serviceWorker' in nav)) return () => undefined;
  let lastCheck = now();

  const check = () => {
    lastCheck = now();
    nav.serviceWorker
      .getRegistration()
      .then((reg) => reg?.update())
      .catch(() => undefined); // 오프라인 등 — 다음에 다시 묻는다
  };

  const timer = win.setInterval(check, intervalMs);
  const onVisible = () => {
    if (doc.visibilityState === 'visible' && now() - lastCheck >= intervalMs) check();
  };
  doc.addEventListener('visibilitychange', onVisible);

  return () => {
    win.clearInterval(timer);
    doc.removeEventListener('visibilitychange', onVisible);
  };
}
