import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { recallView, rememberView } from '@/shared/lib/back-memory';
import { ChevronRight, Footprints } from 'lucide-react';
import { paths } from '@/app/routes/paths';
import { fillPlaceholders } from '@/shared/i18n/dictionary';
import { useSettings } from '@/shared/i18n/use-settings';
import { LoadingSpinner } from '@/shared/components/ui/LoadingSpinner';
import { PageContainer } from '@/shared/components/ui/PageContainer';
import { PageHeader } from '@/shared/components/ui/PageHeader';
import { routeColor } from '@/features/routes/lib/route-colors';
import { Reveal } from '@/shared/components/ui/Reveal';
import { RoutesMap } from '@/features/routes/components/RoutesMap';
import {
  usePilgrimageRoutes,
  useLocalizedRoutes,
  useRoutePaths,
} from '@/features/routes/hooks/use-pilgrimage-routes';

/** 넓은 화면(lg, 1024px 이상)인지. 지도 옆 목록 배치에만 쓴다 */
function useWideScreen(): boolean {
  const [wide, setWide] = useState(
    () => typeof window !== 'undefined' && window.matchMedia?.('(min-width: 1024px)').matches,
  );
  useEffect(() => {
    const mq = window.matchMedia?.('(min-width: 1024px)');
    if (!mq) return;
    const on = () => setWide(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  return wide;
}

/**
 * 순례 코스 목록.
 *
 * 성지 208곳을 낱개로 나열하는 대신, 박해 사건·인물의 이야기 순서로 꿴 코스를 보여준다.
 * 산티아고 가이드(Gronze)가 길을 "하루 구간"으로 나누듯, 우리는 "이야기 구간"으로 나눈다.
 */
export default function RoutesPage() {
  const { t } = useSettings();
  const { data: routesRaw = [], isLoading } = usePilgrimageRoutes();
  const routes = useLocalizedRoutes(routesRaw);
  const { data: linePaths = {} } = useRoutePaths(routesRaw);
  const location = useLocation();
  // 상세를 보고 뒤로 오면 «지도/목록 탭·고른 교구»가 그대로여야 한다 — 기록 칸(location.key)마다 기억
  const saved = recallView(location.key);
  const [view, setView] = useState<'list' | 'map'>(saved?.view === 'map' ? 'map' : 'list');
  const wide = useWideScreen();
  const [diocese, setDiocese] = useState<string | null>(saved?.diocese ?? null);
  useEffect(() => {
    rememberView(location.key, { view, diocese });
  }, [location.key, view, diocese]);
  const shown = diocese ? routes.filter((r) => r.diocese === diocese) : routes;
  const hasMap = routes.some((r) => r.mapLat != null && r.mapLng != null);

  return (
    <PageContainer
      width={wide && view === 'map' ? 'default' : 'narrow'}
      className="min-h-page pb-16"
    >
      <PageHeader back title={t('routesTitle')} sub={t('routesSubtitle')} />

      {hasMap && (
        <div className="mb-4 grid grid-cols-2 gap-2" role="tablist">
          {(['list', 'map'] as const).map((v) => (
            <button
              key={v}
              type="button"
              role="tab"
              aria-selected={view === v}
              onClick={() => setView(v)}
              className={`min-h-11 rounded-lg border text-base font-bold ${
                view === v
                  ? 'border-brand-blue bg-brand-blue text-white'
                  : 'border-app-border bg-white text-app-text'
              }`}
            >
              {t(v === 'list' ? 'routesTabList' : 'routesTabMap')}
            </button>
          ))}
        </div>
      )}

      {/* 지도 보기: 폰은 지도 위·목록 아래 한 줄, 넓은 화면은 지도 왼쪽·목록 오른쪽(사장님 2026-12-19) */}
      <div
        className={
          hasMap && view === 'map'
            ? 'lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-start lg:gap-8'
            : ''
        }
      >
        {hasMap && view === 'map' && (
          <div className="mb-6 lg:sticky lg:top-20 lg:mb-0">
            <RoutesMap
              routes={routes}
              paths={linePaths}
              selectedDiocese={diocese}
              onSelectDiocese={setDiocese}
            />
            <p className="mt-2 text-sm text-app-text-muted">{t('routesMapHint')}</p>
          </div>
        )}

        <div className="flex flex-col gap-3">
          {hasMap && view === 'map' && diocese && (
            <button
              type="button"
              onClick={() => setDiocese(null)}
              className="min-h-11 rounded-lg border border-app-border bg-white px-4 text-left text-base font-bold text-brand-blue"
            >
              {diocese} ({shown.length}) ✕
            </button>
          )}
          {isLoading && <LoadingSpinner label={t('routeLoading')} />}
          {(view === 'map' ? shown : routes).map((route, i) => (
            <Reveal key={route.id} index={i}>
              <Link
                to={paths.routeDetail(route.slug)}
                className="group block rounded-lg border border-app-border bg-white p-5 transition-colors hover:border-brand-blue"
              >
                <div className="mb-1 flex items-center gap-2 text-sm font-bold text-app-text-muted">
                  <Footprints size={14} aria-hidden />
                  {route.stopCount != null && route.stopCount > 0 && (
                    <span>
                      {fillPlaceholders(t('routeStopsCount'), { count: route.stopCount })}
                    </span>
                  )}
                  {route.diocese && <span>{route.diocese}</span>}
                </div>
                <h2 className="mb-1 text-xl font-bold text-app-text group-hover:text-brand-blue">
                  {/* 지도 선과 같은 색 표시 — 지역을 열었을 때 선이 있는 길만 */}
                  {view === 'map' && diocese && (linePaths[route.id]?.length ?? 0) >= 2 && (
                    <span
                      aria-hidden
                      className="mr-2 inline-block h-3 w-6 rounded-full align-middle"
                      style={{ backgroundColor: routeColor(routes.indexOf(route)) }}
                    />
                  )}
                  {route.title}
                </h2>
                {view === 'map' && diocese && (linePaths[route.id]?.length ?? 0) < 2 && (
                  <p className="mb-2 text-sm text-app-text-muted">{t('routesMapNoLine')}</p>
                )}
                {route.subtitle && (
                  <p className="mb-3 text-base text-app-text-muted">{route.subtitle}</p>
                )}
                {route.description && (
                  <p className="line-clamp-2 text-base leading-relaxed text-app-text-muted">
                    {route.description}
                  </p>
                )}
                <div className="mt-4 flex items-center gap-1 text-base font-bold text-brand-blue">
                  {t('routeViewCourse')} <ChevronRight size={16} aria-hidden />
                </div>
              </Link>
            </Reveal>
          ))}
        </div>
      </div>
    </PageContainer>
  );
}
