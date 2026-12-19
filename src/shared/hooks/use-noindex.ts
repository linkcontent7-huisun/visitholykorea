import { useEffect } from 'react';

/**
 * 이 화면을 검색 결과에서 빼 달라는 표시(`<meta name="robots" content="noindex">`)를 단다.
 * 화면을 떠나면 바로 뗀다. 자바스크립트를 실행하는 검색 로봇(구글 등)이 읽는다.
 * 로그인처럼 정해진 주소는 빌드 때 만드는 첫 HTML 에도 같은 표시가 있다(scripts/lib/seo-pages.ts loginMeta).
 */
export function useNoIndex(): void {
  useEffect(() => {
    const meta = document.createElement('meta');
    meta.name = 'robots';
    meta.content = 'noindex';
    document.head.appendChild(meta);
    return () => {
      meta.remove();
    };
  }, []);
}
