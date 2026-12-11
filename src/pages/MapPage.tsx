import { AlertTriangle, Check, MapPin, Search } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { paths } from '@/app/routes/paths';
import { MapLegend, NationalMap } from '@/features/map/components/NationalMap';
import { DioceseProgressList } from '@/features/map/components/DioceseProgressList';
import { QuickDirectionsButtons } from '@/shared/components/ui/QuickDirectionsButtons';
import { useVisitedSites } from '@/features/map/hooks/use-visited';
import { almostSiteIds, buildNudge, computeDioceseProgress } from '@/features/map/lib/progress';
import { SiteThumbnail } from '@/features/sites/components/SiteThumbnail';
import { useLocalizedSites, useSites } from '@/features/sites/hooks/use-sites';
import { fillPlaceholders } from '@/shared/i18n/dictionary';
import { localizeDomainValue, localizeRegionName } from '@/shared/i18n/domain-labels';
import { useSettings } from '@/shared/i18n/use-settings';
import { Button, ButtonLink } from '@/shared/components/ui/Button';
import { Chip } from '@/shared/components/ui/Chip';
import { useFeaturedPhotos } from '@/features/sites/hooks/use-featured-photos';
import type { HolySite } from '@/shared/types/domain';

/**
 * 지도 화면 — "내가 어디까지 왔고 어디가 남았나".
 *
 * 여기 쓰는 지도는 길찾기용이 아니라 **조망용**이다(카카오맵 SDK 연동은 ADR 0003 참고).
 * 208곳을 한 화면에 놓고, 다녀온 곳·거의 다 찬 교구에 남은 곳·아직 안 간 곳을
 * 세 가지 핀으로 구분한다.
 *
 * ## 반응형 (시안 1c · 지도 우선 분할)
 * 모바일은 지금까지처럼 위에서 아래로 흐른다: 지도 → 선택 카드 → 교구 진행 → 목록.
 * 데스크톱(1024px 이상)에서는 **왼쪽 452px 목록 + 오른쪽 지도**로 접힌다. 순례 계획은
 * 결국 "어디서 어디로"의 문제이고, 목록과 지도를 동시에 보는 것은 모바일로는 만들 수
 * 없는 유일한 가치다.
 *
 * 지도를 두 벌 그리지 않는다 — 같은 노드를 폭에 따라 다른 자리에 꽂는다. 208개 핀의
 * SVG 를 두 번 그리면 그만큼 느려지고, 이것은 배치가 아니라 성능의 문제라서
 * `wideView`(matchMedia, 첫 렌더에서 이미 값이 정해져 있어 깜빡임이 없다)를 쓴다.
 */
export default function MapPage() {
  // 공식 사진이 없는 성지는 순례자가 보내준(승인된) 사진으로 채운다
  const { data: featured = {} } = useFeaturedPhotos();
  const { t, language, wideView } = useSettings();
  const [selectedDiocese, setSelectedDiocese] = useState('전체');
  const [keyword, setKeyword] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const { data: sitesRaw = [], isLoading, isError, refetch } = useSites({ limit: 300 });
  const sites = useLocalizedSites(sitesRaw);
  const { visits, visitedIds, toggle } = useVisitedSites();

  // 진행률은 필터와 무관하게 **전체 기준**으로 센다.
  const progress = useMemo(() => computeDioceseProgress(sites, visitedIds), [sites, visitedIds]);
  const almostIds = useMemo(() => almostSiteIds(progress), [progress]);
  const nudge = useMemo(() => buildNudge(progress, language), [progress, language]);

  const visibleSites = useMemo(() => {
    const term = keyword.trim();
    return sites.filter((site) => {
      const dioceseMatch = selectedDiocese === '전체' || site.region === selectedDiocese;
      const keywordMatch = !term || site.name.includes(term) || site.location.includes(term);
      return dioceseMatch && keywordMatch;
    });
  }, [sites, selectedDiocese, keyword]);

  const selectedSite = useMemo(
    () => sites.find((s) => s.id === selectedId) ?? null,
    [sites, selectedId],
  );

  const totalVisited = visitedIds.size;

  /**
   * 핀을 눌렀을 때 왼쪽 목록에서 그 성지가 보이도록 목록만 스크롤한다.
   * `scrollIntoView` 는 페이지 전체를 움직여 지도까지 튀게 만들므로 쓰지 않고,
   * 목록 컨테이너의 `scrollTop` 을 직접 계산한다.
   */
  const listRef = useRef<HTMLDivElement | null>(null);
  const rowRefs = useRef<Record<string, HTMLDivElement | null>>({});
  useEffect(() => {
    if (!wideView || !selectedId) return;
    const list = listRef.current;
    const row = rowRefs.current[selectedId];
    if (!list || !row) return;
    list.scrollTop = row.offsetTop - list.clientHeight / 2 + row.clientHeight / 2;
  }, [selectedId, wideView]);

  /** 지도 노드 — 폭에 따라 꽂히는 자리만 달라진다. */
  const mapNode = isLoading ? (
    <div className="h-72 w-full animate-pulse rounded-lg bg-app-bg" />
  ) : (
    <NationalMap
      sites={sites}
      visits={visits}
      visitedIds={visitedIds}
      almostIds={almostIds}
      selectedId={selectedId}
      onSelect={setSelectedId}
      highlightDiocese={selectedDiocese}
    />
  );

  /** 핀·목록에서 고른 성지 카드. 구글맵처럼 정보보다 행동이 먼저 온다. */
  const selectedCard = selectedSite && (
    <div className="rounded-lg border border-brand-blue/40 bg-white p-5">
      <span className="text-sm font-bold text-brand-blue">
        {localizeRegionName(selectedSite.region, language)} ·{' '}
        {localizeDomainValue(selectedSite.category, t)}
      </span>
      <h2 className="mt-0.5 text-lg font-bold text-app-text">{selectedSite.name}</h2>
      <p className="mt-1 text-sm text-app-text-muted">{selectedSite.location}</p>

      <div className="mt-4 flex gap-2">
        <Button
          variant={visitedIds.has(selectedSite.id) ? 'primary' : 'neutral'}
          size="sm"
          onClick={() => toggle(selectedSite.id)}
          className="flex-1"
          aria-pressed={visitedIds.has(selectedSite.id)}
        >
          <Check size={16} aria-hidden />
          {visitedIds.has(selectedSite.id) ? t('visited') : t('markVisited')}
        </Button>
        <ButtonLink
          to={paths.siteDetail(selectedSite.id)}
          variant="secondary"
          size="sm"
          className="flex-1"
        >
          {t('viewSiteDetail')}
        </ButtonLink>
      </div>

      {/* 이 지도는 조망용이라 실제 길찾기가 없다는 피드백(2026-09-07) — 여기서 바로 연결한다.
          🔴 구글(안드로이드)·애플(iOS) 버튼도 함께 줬었다(WYD 외국인 방문자 요청, 09-07) —
          국내에서는 안 쓰인다는 사장님 지적(2026-09-19)으로 `map-links.ts` 에서 전부 뺐다. */}
      {selectedSite.coordinates.lat != null && selectedSite.coordinates.lng != null && (
        <div className="mt-3 flex justify-center border-t border-app-border pt-3">
          <QuickDirectionsButtons
            destination={{
              name: selectedSite.name,
              lat: selectedSite.coordinates.lat,
              lng: selectedSite.coordinates.lng,
            }}
            siteName={selectedSite.name}
          />
        </div>
      )}
    </div>
  );

  return (
    <div className="bg-app-bg lg:flex lg:h-[calc(100dvh-72px)] lg:overflow-hidden">
      {/* ── 왼쪽(데스크톱) / 위아래 흐름(모바일) ───────────────────────── */}
      <div
        ref={listRef}
        className="relative lg:w-[452px] lg:shrink-0 lg:overflow-y-auto lg:border-r lg:border-app-border lg:bg-white"
      >
        <div className="px-3 pb-2 pt-6 lg:px-5">
          <h1 className="mb-1 font-display text-[1.625rem] leading-tight text-app-text lg:text-3xl">
            {t('mapOverviewTitle')}
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-app-text-muted">{t('mapOverviewNote')}</p>
          <p className="text-base text-app-text-muted">
            {isLoading
              ? t('loading')
              : fillPlaceholders(t('mapProgress'), { n: totalVisited, total: sites.length })}
          </p>

          {nudge && (
            <p className="mt-3 rounded-lg bg-brand-soft px-4 py-3 text-sm font-bold text-brand-blue">
              {nudge}
            </p>
          )}

          {isError && (
            <div className="mt-3 flex items-start gap-3 rounded-lg border border-red-100 bg-red-50 px-4 py-3">
              <AlertTriangle size={18} className="mt-0.5 shrink-0 text-red-500" aria-hidden />
              <div className="min-w-0 flex-1">
                <p className="text-base font-bold text-red-700">{t('mapSitesErrorTitle')}</p>
                <p className="mt-1 text-sm leading-relaxed text-red-700">
                  {t('mapSitesErrorBody')}
                </p>
                <Button variant="neutral" size="sm" onClick={() => void refetch()} className="mt-3">
                  {t('retry')}
                </Button>
              </div>
            </div>
          )}
        </div>

        {/* 지도 — 모바일에서만 여기에 온다 */}
        {!wideView && (
          <div className="px-3 lg:px-5">
            <div className="rounded-lg border border-app-border bg-white p-4">
              {mapNode}
              <div className="mt-3 border-t border-app-border pt-3">
                <MapLegend />
              </div>
            </div>
          </div>
        )}

        {/* 선택 카드 — 모바일에서만 여기에 온다(데스크톱은 지도 위에 뜬다) */}
        {!wideView && selectedCard && <div className="mt-4 px-3 lg:px-5">{selectedCard}</div>}

        {/* 검색 */}
        <div className="mt-6 px-3 lg:mt-2 lg:px-5">
          <div className="relative">
            <Search
              className="absolute left-4 top-1/2 -translate-y-1/2 text-app-text-muted"
              size={20}
              aria-hidden
            />
            <input
              type="search"
              name="q"
              autoComplete="off"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder={t('mapSearchSite')}
              aria-label={t('mapSearchSite')}
              className="min-h-12 w-full rounded-lg border border-app-border bg-white pl-12 pr-4 text-base font-bold text-app-text focus:border-brand-blue"
            />
          </div>

          {selectedDiocese !== '전체' && (
            <Chip active onClick={() => setSelectedDiocese('전체')} className="mt-3">
              {fillPlaceholders(t('clearDioceseFilter'), {
                diocese: localizeRegionName(selectedDiocese, language),
              })}
            </Chip>
          )}
        </div>

        {/* 목록 — 데스크톱에서는 마우스를 올리면 지도의 핀이 함께 강조된다 */}
        <div className="space-y-3 px-3 py-6 pb-32 lg:px-5 lg:pb-6">
          {isLoading ? (
            [1, 2, 3].map((i) => <div key={i} className="h-20 animate-pulse rounded-lg bg-white" />)
          ) : visibleSites.length === 0 ? (
            <p className="py-16 text-center text-base text-app-text-muted">
              {t('noSitesMatchFilter')}
            </p>
          ) : (
            visibleSites.map((site) => (
              <MapListRow
                key={site.id}
                site={site}
                photoUrl={featured[site.id] ?? null}
                visited={visitedIds.has(site.id)}
                visitedLabel={t('visited')}
                categoryLabel={localizeDomainValue(site.category, t)}
                active={site.id === selectedId}
                onHover={() => wideView && setSelectedId(site.id)}
                rowRef={(el) => {
                  rowRefs.current[site.id] = el;
                }}
              />
            ))
          )}
        </div>

        {/* 교구별 진행 — 데스크톱에서는 목록 아래에 계속 둔다 */}
        <div className="px-3 pb-10 lg:px-5 lg:pb-8">
          <h2 className="mb-3 text-lg font-bold text-app-text">{t('dioceseProgress')}</h2>
          <DioceseProgressList
            progress={progress}
            selectedDiocese={selectedDiocese}
            onSelectDiocese={(d) => setSelectedDiocese(d === selectedDiocese ? '전체' : d)}
          />
        </div>
      </div>

      {/* ── 오른쪽(데스크톱 전용) 지도 ─────────────────────────────────── */}
      {wideView && (
        <div className="relative hidden flex-1 items-center justify-center bg-app-bg p-10 lg:flex">
          <div className="w-full max-w-[620px]">{mapNode}</div>

          <div className="absolute bottom-6 left-8 rounded-lg border border-app-border bg-white/95 px-5 py-3 backdrop-blur-md">
            <MapLegend />
          </div>

          {selectedCard && (
            <div className="absolute bottom-6 right-8 w-[320px]">{selectedCard}</div>
          )}
        </div>
      )}
    </div>
  );
}

/** 목록 한 줄. 선택된 줄은 왼쪽 띠로 표시한다 — 지도의 핀과 짝이 맞는다. */
function MapListRow({
  site,
  photoUrl,
  visited,
  visitedLabel,
  categoryLabel,
  active,
  onHover,
  rowRef,
}: {
  site: HolySite;
  photoUrl: string | null;
  visited: boolean;
  visitedLabel: string;
  /** 분류(순교성지 등)를 지금 언어로 바꾼 것 */
  categoryLabel: string;
  active: boolean;
  onHover: () => void;
  rowRef: (el: HTMLDivElement | null) => void;
}) {
  return (
    <div ref={rowRef} onMouseEnter={onHover}>
      <Link
        to={paths.siteDetail(site.id)}
        className={`flex items-center gap-4 rounded-lg border bg-white p-4 transition-colors hover:border-brand-blue ${
          active ? 'border-brand-blue ring-1 ring-brand-blue/20' : 'border-app-border'
        }`}
        id={`map-item-${site.id}`}
      >
        <div className="relative flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-app-panel text-brand-blue">
          {site.imageUrl ? (
            <SiteThumbnail
              imageUrl={site.imageUrl}
              pilgrimUrl={photoUrl}
              name={site.name}
              category={site.category}
              className="h-full w-full object-cover"
            />
          ) : (
            <MapPin size={20} aria-hidden />
          )}
          {visited && (
            <span
              className="absolute -right-0.5 -top-0.5 flex size-5 items-center justify-center rounded-full bg-brand-blue text-white"
              aria-label={visitedLabel}
            >
              <Check size={12} aria-hidden />
            </span>
          )}
        </div>
        <div className="min-w-0 flex-1">
          <span className="text-xs font-bold text-brand-blue">{categoryLabel}</span>
          <h3 className="truncate text-base font-bold text-app-text">{site.name}</h3>
          <p className="mt-0.5 truncate text-sm text-app-text-muted">{site.location}</p>
        </div>
      </Link>
    </div>
  );
}
