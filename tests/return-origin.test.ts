import { describe, expect, it } from 'vitest';
import { 돌아갈_주소, 돌아갈_쿠키, 허용된_출처 } from '../supabase/functions/_shared/return-origin';

const APP_URL = 'https://www.visitholykorea.com';

describe('폰 카카오·네이버 로그인 — 시작한 주소로 돌아가기', () => {
  it('맨주소·www 만 받는다(경로는 버리고 출처만)', () => {
    expect(허용된_출처('https://visitholykorea.com')).toBe('https://visitholykorea.com');
    expect(허용된_출처('https://visitholykorea.com/login?x=1')).toBe('https://visitholykorea.com');
    expect(허용된_출처('https://www.visitholykorea.com')).toBe('https://www.visitholykorea.com');
  });
  it('다른 주소·http·흉내 낸 도메인은 버린다 — 열린 리디렉트 방지', () => {
    expect(허용된_출처('https://evil.example')).toBeNull();
    expect(허용된_출처('http://visitholykorea.com')).toBeNull();
    expect(허용된_출처('https://visitholykorea.com.evil.example')).toBeNull();
    expect(허용된_출처('javascript:alert(1)')).toBeNull();
    expect(허용된_출처(null)).toBeNull();
    expect(허용된_출처('아무말')).toBeNull();
  });
  it('허용된 주소면 쿠키를 심고, 아니면 심지 않는다', () => {
    const c = 돌아갈_쿠키('kakao_oauth_return', 'https://visitholykorea.com');
    expect(c).toContain('kakao_oauth_return=https%3A%2F%2Fvisitholykorea.com;');
    expect(c).toContain('HttpOnly');
    expect(돌아갈_쿠키('kakao_oauth_return', 'https://evil.example')).toBeNull();
  });
  it('콜백은 쿠키의 주소로 — 맨주소에서 시작하면 맨주소/ 로 돌아간다', () => {
    const cookie = `kakao_oauth_state=abc; kakao_oauth_return=${encodeURIComponent('https://visitholykorea.com')}`;
    expect(돌아갈_주소(cookie, 'kakao_oauth_return', APP_URL)).toBe('https://visitholykorea.com/');
  });
  it('쿠키가 없거나 바꿔치기됐으면 예전처럼 APP_URL 그대로', () => {
    expect(돌아갈_주소(null, 'kakao_oauth_return', APP_URL)).toBe(APP_URL);
    expect(
      돌아갈_주소(
        `kakao_oauth_return=${encodeURIComponent('https://evil.example')}`,
        'kakao_oauth_return',
        APP_URL,
      ),
    ).toBe(APP_URL);
  });
});
