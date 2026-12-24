import { Analytics } from '@vercel/analytics/react';
import { RouterProvider } from 'react-router-dom';
import { TranslationsPrefetch } from './providers/TranslationsPrefetch';
import { FirstVisitLanguageDialog } from '@/shared/i18n/FirstVisitLanguageDialog';
import { AppProviders } from './providers/AppProviders';
import { router } from './routes/router';
import { markSharedEntryOnLoad } from '@/shared/lib/shared-entry';

// 공유 링크로 시작한 탭이면 표시 — 언어 선택·소식·퀴즈 창을 띄우지 않는다
markSharedEntryOnLoad();

export function App() {
  return (
    <AppProviders>
      <RouterProvider router={router} />
      {/* 저장된 언어가 없는 첫 방문에만 뜬다(2026-12-11) */}
      <FirstVisitLanguageDialog />
      <TranslationsPrefetch />
      {/*
        방문 통계(v7.0, 2026-11-13 사장님 결정): 지금까지 몇 명이 왔는지조차 몰랐다.
        Vercel Web Analytics 는 쿠키를 쓰지 않아 동의 팝업이 필요 없다.
        Vercel 대시보드에서 Analytics 를 켜야 수집이 시작된다(꺼져 있으면 아무 일도 안 한다).
      */}
      <Analytics />
    </AppProviders>
  );
}
