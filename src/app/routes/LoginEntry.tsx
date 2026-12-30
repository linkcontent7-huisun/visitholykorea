// 🔒 2026-12-27 사장님 지시: 「홈 화면 추가」 코드는 사장님 허락 없이 고치지 않는다. 이유·지킴이 시험은 docs/40-knowledge/보호-목록.md
import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { paths } from './paths';
import { shouldOpenHomeInsteadOfLogin } from './login-entry';
import { isStandalone } from '@/shared/lib/install-prompt';

/** 로그인 화면 입구 — 홈 화면 아이콘이 /login 을 열었으면 첫 화면으로 보낸다 (login-entry.ts) */
export function LoginEntry({ children }: { children: ReactNode }) {
  const location = useLocation();
  const toHome = shouldOpenHomeInsteadOfLogin({
    locationKey: location.key,
    userAgent: typeof navigator === 'undefined' ? '' : navigator.userAgent,
    standalone: isStandalone(),
  });
  if (toHome) return <Navigate to={paths.home} replace />;
  return children;
}
