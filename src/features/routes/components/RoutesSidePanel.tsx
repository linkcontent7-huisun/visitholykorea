import { Link } from 'react-router-dom';
import { ChevronRight, Footprints } from 'lucide-react';
import { paths } from '@/app/routes/paths';
import { fillPlaceholders } from '@/shared/i18n/dictionary';
import { localizeRegionName } from '@/shared/i18n/domain-labels';
import { useSettings } from '@/shared/i18n/use-settings';
import { usePilgrimageRoutes, useLocalizedRoutes } from '../hooks/use-pilgrimage-routes';

/**
 * 성지 찾기 지도 오른쪽의 순례코스 목록(사장님 2026-12-19).
 * 처음엔 전국 순례코스를 쭉 보여 주고, 지도에서 교구를 누르면 그 교구의 순례코스만 모아 보여 준다.
 */
export function RoutesSidePanel({
  diocese,
  onShowAll,
}: {
  diocese: string | null;
  onShowAll: () => void;
}) {
  const { t, language } = useSettings();
  const { data: raw = [] } = usePilgrimageRoutes();
  const routes = useLocalizedRoutes(raw);
  const shown = diocese ? routes.filter((r) => r.diocese === diocese) : routes;

  return (
    <aside aria-label={t('routesTitle')} className="w-[340px] shrink-0">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className="text-lg font-extrabold text-app-text">
          {diocese
            ? fillPlaceholders(t('searchRoutesByDiocese'), {
                name: localizeRegionName(diocese, language),
                count: shown.length,
              })
            : fillPlaceholders(t('searchRoutesAll'), { count: routes.length })}
        </h2>
        {diocese && (
          <button
            type="button"
            onClick={onShowAll}
            className="min-h-11 shrink-0 px-2 text-sm font-bold text-brand-blue underline"
          >
            {t('searchRoutesShowAll')}
          </button>
        )}
      </div>
      {shown.length === 0 ? (
        <p className="rounded-lg border border-app-border bg-white p-4 text-sm text-app-text-muted">
          {t('searchRoutesNone')}
        </p>
      ) : (
        <ul className="space-y-2">
          {shown.map((r) => (
            <li key={r.id}>
              <Link
                to={paths.routeDetail(r.slug)}
                className="group block rounded-lg border border-app-border bg-white p-3 transition-colors hover:border-brand-blue"
              >
                <p className="mb-0.5 flex items-center gap-1.5 text-xs font-bold text-app-text-muted">
                  <Footprints size={12} aria-hidden />
                  {r.diocese && <span>{localizeRegionName(r.diocese, language)}</span>}
                  {r.distanceKm != null && <span>{r.distanceKm}km</span>}
                </p>
                <p className="flex items-center justify-between gap-2 text-base font-bold text-app-text group-hover:text-brand-blue">
                  <span>{r.title}</span>
                  <ChevronRight size={16} aria-hidden className="shrink-0" />
                </p>
                {r.subtitle && <p className="text-sm text-app-text-muted">{r.subtitle}</p>}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </aside>
  );
}
