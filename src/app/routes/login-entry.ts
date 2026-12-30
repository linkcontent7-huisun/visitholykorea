// 🔒 2026-12-27 사장님 지시: 「홈 화면 추가」 코드는 사장님 허락 없이 고치지 않는다. 이유·지킴이 시험은 docs/40-knowledge/보호-목록.md
/**
 * 홈 화면 아이콘이 로그인 화면을 여는 문제 (2026-12-30 사장님: «홈화면에 추가하면 제대로 비지트홀리코리아
 * 첫앤딩화면으로 나와야하는데 로그인 화면으로 첫페이지가 보이는것도 문제야», 고치는 것 허락 받음).
 *
 * 원인: 네이버·카카오 앱 안 브라우저의 「홈 화면에 추가」는 manifest 의 start_url('/')을 쓰지 않고
 * **그때 보던 주소**를 그대로 저장한다. 로그인 화면(/login)에서 메뉴를 열어 추가하면 아이콘이 /login 을
 * 연다. 우리 설치 안내(use-shortcut-points-home)는 안내 시트가 떠 있을 때만 주소를 '/' 로 바꿔 두므로,
 * 안내를 거치지 않고 메뉴에서 바로 추가하면 막지 못했다.
 *
 * 그래서 로그인 화면이 **앱의 첫 화면으로** 열렸는데(앱 안에서 눌러 온 게 아님) 그것이 홈 화면 아이콘으로
 * 열렸을 수 있는 환경(앱 안 브라우저 또는 설치된 앱 창)이면 첫 화면('/')으로 보낸다.
 * 보통 브라우저에서 주소를 직접 쳐서 /login 을 여는 경우는 그대로 로그인 화면이다.
 */
export interface LoginEntryEnv {
  /** react-router location.key — 앱 안에서 이동해 오지 않은 첫 화면이면 'default' */
  locationKey: string;
  userAgent: string;
  /** 홈 화면 앱 창(display-mode: standalone)으로 실행 중인지 */
  standalone: boolean;
}

const IN_APP_UA = /KAKAOTALK|NAVER\(inapp|DaumApps|Instagram|FBAN|FBAV|Line\//i;

export function shouldOpenHomeInsteadOfLogin(env: LoginEntryEnv): boolean {
  if (env.locationKey !== 'default') return false;
  return env.standalone || IN_APP_UA.test(env.userAgent);
}
