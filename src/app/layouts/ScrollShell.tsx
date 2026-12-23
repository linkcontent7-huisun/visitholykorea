import { useLayoutEffect, useRef, type ReactNode } from 'react';
import { useLocation, useNavigationType } from 'react-router-dom';
import { recallAppScroll, rememberAppScroll } from '@/shared/lib/back-memory';

/**
 * 앱 전체의 스크롤 상자.
 *
 * 왜 body 가 아니라 이 상자를 스크롤시키는가 — 휴대폰 브라우저는 body 가 스크롤될 때
 * 자기 주소창을 접었다 폈다 한다. 그때마다 화면 높이가 바뀌어 `fixed` 하단 탭이
 * 출렁이고, 탭 아래로 브라우저 주소창이 비집고 올라왔다 (2026-09-12 사장님 실기기
 * 보고). body 를 잠그고 이 상자만 스크롤되게 하면 브라우저가 주소창을 움직일 이유가
 * 없어져 하단 탭이 제자리에 붙어 있는다.
 *
 * 스크롤 위치 복원은 react-router 의 `ScrollRestoration` 이 window 만 다루므로
 * 여기서 직접 한다 — 새 화면은 맨 위에서, 뒤로가기는 있던 자리에서.
 */
const positions = new Map<string, number>();

export function ScrollShell({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const location = useLocation();
  const navigationType = useNavigationType();

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const key = location.key;
    const target = navigationType === 'POP' ? (positions.get(key) ?? recallAppScroll(key) ?? 0) : 0;
    el.scrollTop = target;
    // 목록이 서버에서 늦게 채워지면 첫 시도에서는 아직 그 높이까지 못 간다 — 높이가 생길 때까지 잠깐 다시 맞춘다
    let tries = 0;
    let raf = 0;
    const retry = () => {
      if (target <= 0 || Math.abs(el.scrollTop - target) < 2 || tries++ > 40) return;
      el.scrollTop = target;
      raf = window.setTimeout(retry, 50);
    };
    if (target > 0) raf = window.setTimeout(retry, 50);
    // 화면을 떠날 때 읽으면 이미 새 화면으로 바뀌어 0 일 수 있다 — 스크롤하는 동안 계속 적어 둔다
    let last = target;
    let lastHeight = el.scrollHeight;
    let timer = 0;
    const onScroll = () => {
      // 다음 화면을 불러오는 동안 내용이 짧아져 브라우저가 위치를 끌어올린 것은 사용자가 한 스크롤이 아니다 — 적지 않는다
      if (el.scrollHeight < lastHeight && el.scrollTop < last) return;
      lastHeight = el.scrollHeight;
      last = el.scrollTop;
      positions.set(key, last);
      window.clearTimeout(timer);
      timer = window.setTimeout(() => rememberAppScroll(key, last), 150);
    };
    el.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.clearTimeout(raf);
      window.clearTimeout(timer);
      el.removeEventListener('scroll', onScroll);
      positions.set(key, last);
      rememberAppScroll(key, last);
    };
  }, [location.key, navigationType]);

  return (
    <div ref={ref} id="app-scroll" className="h-dvh overflow-y-auto overscroll-none">
      {children}
    </div>
  );
}
