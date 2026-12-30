// 🔒 2026-12-27 사장님 지시: 「홈 화면 추가」 코드는 사장님 허락 없이 고치지 않는다. 이유·지킴이 시험은 docs/40-knowledge/보호-목록.md
/**
 * 🔒 2026-12-27 사장님 지시: 「홈 화면 추가」 코드는 사장님 허락 없이 고치지 않는다 (docs/40-knowledge/보호-목록.md).
 *
 * 홈 화면 아이콘을 누르면 **늘 첫 화면(`/`, 명동대성당이 보이는 홈)** 으로 열리게 한다 (2026-12-27 사장님 질문).
 *
 * 크롬·삼성 인터넷의 «설치»(설치 창)는 manifest 의 start_url('/')로 열려 문제가 없다. 그런데 네이버 앱
 * «홈 화면에 추가», 삼성 인터넷 «현재 페이지 추가», 아이폰 «홈 화면에 추가» 같은 **바로가기**는 그 순간
 * 주소창의 주소를 그대로 저장한다. 안내를 보는 곳이 더보기(/menu)나 /install 이라 아이콘이 그 화면을 열게 된다.
 * 그래서 안내가 떠 있는 동안만 주소창을 `/` 로 바꿔 두고(history.replaceState — 화면은 그대로), 안내를 닫으면
 * 원래 주소로 되돌린다. 바로가기 이름도 그 순간의 탭 제목을 쓰므로 앱 이름으로 바꿔 둔다.
 * 안내 도중 다른 화면으로 옮겼으면(라우터가 새 기록을 만듦) 되돌리지 않는다 — 옮긴 화면의 주소가 맞다.
 */
import { useEffect } from 'react';
import { getGuideKind, type GuideKind } from '@/shared/lib/install-guide';

/** 바로가기를 «지금 주소»로 만드는 경우 — 설치 창(prompt)·앱 안 브라우저·PC 는 해당 없음 */
const SHORTCUT_KINDS: ReadonlySet<GuideKind> = new Set([
  'android-naver',
  'android-samsung',
  'android-chrome',
  'android-other',
  'ios-safari',
  'ios-browser',
]);

/** DocumentTitleSync 가 이 표시가 있는 동안 탭 제목을 덮어쓰지 않는다 */
export const TITLE_HOLD_ATTR = 'titleHold';

export function useShortcutPointsHome(appName: string): void {
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (!SHORTCUT_KINDS.has(getGuideKind())) return;
    const prevUrl = window.location.pathname + window.location.search + window.location.hash;
    const prevTitle = document.title;
    const root = document.documentElement;
    const entryState: unknown = window.history.state;
    // replaceState 는 state 를 복사해 넣으므로 같은 객체로 비교할 수 없다 — 글자로 바꿔 비교한다
    const entryKey = JSON.stringify(entryState ?? null);
    if (prevUrl !== '/') window.history.replaceState(entryState, '', '/');
    root.dataset[TITLE_HOLD_ATTR] = '1';
    document.title = appName;
    return () => {
      delete root.dataset[TITLE_HOLD_ATTR];
      // 같은 기록(같은 state)에 머물러 있을 때만 원래 주소로 — 다른 화면으로 옮겼으면 그대로 둔다
      if (
        JSON.stringify(window.history.state ?? null) === entryKey &&
        window.location.pathname === '/' &&
        prevUrl !== '/'
      ) {
        window.history.replaceState(entryState, '', prevUrl);
        document.title = prevTitle;
      }
    };
  }, [appName]);
}
