// 🔒 2026-12-27 사장님 지시: 「홈 화면 추가」 코드는 사장님 허락 없이 고치지 않는다. 이유·지킴이 시험은 docs/40-knowledge/보호-목록.md
import { describe, expect, it } from 'vitest';
import { shouldOpenHomeInsteadOfLogin } from './login-entry';

const NAVER =
  'Mozilla/5.0 (Linux; Android 14; SM-S918N; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/131.0 Mobile Safari/537.36 NAVER(inapp; search; 2000; 12.10.2; 14)';
const CHROME =
  'Mozilla/5.0 (Linux; Android 14; SM-S918N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36';

describe('🔒 홈 화면 아이콘이 /login 을 열면 첫 화면으로 (2026-12-30 사장님 요청)', () => {
  it('네이버 앱에서 /login 이 첫 화면으로 열리면(아이콘) → 첫 화면', () => {
    expect(
      shouldOpenHomeInsteadOfLogin({ locationKey: 'default', userAgent: NAVER, standalone: false }),
    ).toBe(true);
  });
  it('설치된 앱 창에서 /login 이 첫 화면으로 열리면 → 첫 화면', () => {
    expect(
      shouldOpenHomeInsteadOfLogin({ locationKey: 'default', userAgent: CHROME, standalone: true }),
    ).toBe(true);
  });
  it('앱 안에서 「로그인」을 눌러 온 경우는 로그인 화면 그대로', () => {
    expect(
      shouldOpenHomeInsteadOfLogin({ locationKey: 'k3x9', userAgent: NAVER, standalone: false }),
    ).toBe(false);
  });
  it('보통 브라우저에서 주소를 쳐서 연 /login 은 로그인 화면 그대로', () => {
    expect(
      shouldOpenHomeInsteadOfLogin({
        locationKey: 'default',
        userAgent: CHROME,
        standalone: false,
      }),
    ).toBe(false);
  });
});
