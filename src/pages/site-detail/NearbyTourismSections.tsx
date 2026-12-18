import { Compass } from 'lucide-react';
import { WalkingCourseCard } from '@/features/sites/components/WalkingCourseCard';
import { useNearbyFacilities } from '@/features/sites/hooks/use-nearby-tour';
import { useWalkingCoursesNear } from '@/features/sites/hooks/use-tour-extras';
import { GROUP_LABEL_KEY } from '@/features/sites/lib/nearby-facilities';
import { ScrollHintRow } from '@/shared/components/ui/ScrollHintRow';
import { SectionHeading } from '@/shared/components/ui/SectionHeading';
import { SquircleSurface } from '@/shared/components/ui/SquircleSurface';
import { useSettings } from '@/shared/i18n/use-settings';
import { fillPlaceholders } from '@/shared/i18n/dictionary';
import { naverPlaceUrl } from '@/shared/lib/map-links';
import { hasHangul, romanizeKorean } from '@/shared/lib/korean-romanize';
import type { HolySite } from '@/shared/types/domain';

/** 가는 김에 둘러볼 곳 — 레포츠·쇼핑은 도보권 밖으로 벗어나는 유형이라 뺀다(사장님 지적, 2026-09-17) */
const HIDDEN_FACILITY_GROUPS = new Set(['레포츠', '쇼핑']);

/**
 * 「둘러볼 곳」(TourAPI 편의시설)과 근처 걷기길 (#102 에서 페이지에서 떼어 냄).
 * 페이지의 space-y 간격을 그대로 받도록 감싸는 요소 없이 형제 노드로 돌려준다.
 */
export function NearbyTourismSections({ site }: { site: HolySite }) {
  const { t, language } = useSettings();
  // es·fr 관광공사 서비스는 번역이 없는 곳의 이름을 한글로 준다 — 보이는 글자만 로마자로(검색 링크는 원래 이름 그대로)
  const shownName = (title: string) =>
    (language === 'es' || language === 'fr') && hasHangul(title) ? romanizeKorean(title) : title;
  const {
    data: facilityGroupsRaw = [],
    isFetching: facilitiesLoading,
    isError: facilitiesError,
    refetch: retryFacilities,
  } = useNearbyFacilities(site.coordinates);
  const facilityGroups = facilityGroupsRaw.filter((g) => !HIDDEN_FACILITY_GROUPS.has(g.group));
  const { data: walkingCourses = [] } = useWalkingCoursesNear(site);

  return (
    <>
      {/* 「주변 정보」 절은 「둘러볼 곳」(TourAPI 편의시설)과 장소 기준 걷기길만 남긴다.
            성지가 알려주는 주변(DB 큐레이션)과 근처 행사(TourAPI)는 화면에서 뺐다. */}
      {/* 호출이 실패해도 소리 없이 사라지지 않게 — 안내와 «다시 시도»(2026-12-18, 폰에서 처음 호출이 429 로 실패하는 경우가 많았다) */}
      {!facilitiesLoading && facilitiesError && (
        <SquircleSurface
          as="div"
          borderColor="var(--color-app-border)"
          borderDashed
          className="bg-white p-5 text-base text-app-text-muted"
        >
          <p>{t('siteNearbyTourismError')}</p>
          <button
            type="button"
            onClick={() => void retryFacilities()}
            className="mt-3 flex min-h-11 items-center rounded-lg bg-brand-soft px-4 text-sm font-bold text-brand-blue"
          >
            {t('retry')}
          </button>
        </SquircleSurface>
      )}
      {!facilitiesLoading && !facilitiesError && facilityGroups.length === 0 && (
        <SquircleSurface
          as="p"
          borderColor="var(--color-app-border)"
          borderDashed
          className="bg-white p-5 text-base text-app-text-muted"
        >
          {t('siteNearbyTourismEmpty')}
        </SquircleSurface>
      )}

      {/*
          주변 편의시설 — 맛집·숙박·볼거리를 한 화면에서 본다(관광공사 유형 그대로, 레포츠·쇼핑은 뺐다).
          TourAPI 를 한 번만 부르고 유형으로 나눈다(저장하지 않는다).
          빈 유형은 아예 그리지 않는다 — 시골 성지의 빈 탭은 정보가 없는 앱으로 보인다.
        */}
      {(facilitiesLoading || facilityGroups.length > 0) && (
        <section>
          <SectionHeading title={t('siteNearbyTitle')} />

          {facilitiesLoading ? (
            <div className="no-scrollbar -mx-3 flex gap-4 overflow-x-auto px-3 lg:-mx-5 lg:px-5">
              {[1, 2, 3].map((i) => (
                <SquircleSurface
                  key={i}
                  className="h-64 w-44 flex-shrink-0 animate-pulse bg-app-bg"
                />
              ))}
            </div>
          ) : (
            <div className="space-y-8">
              {facilityGroups.map(({ group, spots }) => (
                <div key={group}>
                  <h3 className="mb-3 text-lg font-bold text-app-text">
                    {t(GROUP_LABEL_KEY[group])}
                  </h3>
                  <ScrollHintRow className="-mx-3 flex gap-4 px-3 lg:-mx-5 lg:px-5">
                    {spots.map((spot) => (
                      <SquircleSurface
                        as="a"
                        key={spot.contentid}
                        // 누르면 내비가 아니라 네이버 지도의 그 장소 설명 화면(사장님 2026-12-04).
                        // 9/17 「이름 검색은 엉뚱한 곳」 지적이 있어 이름에 시·군·구를 붙여 찾는다. 길찾기는 네이버 화면에서
                        href={naverPlaceUrl(spot.title, spot.addr1)}
                        target="_blank"
                        rel="noreferrer noopener"
                        aria-label={fillPlaceholders(t('viewOnKakaoMap'), { title: spot.title })}
                        borderColor="var(--color-app-border)"
                        borderClassName="transition-colors group-hover:stroke-brand-blue"
                        className="group w-44 flex-shrink-0 overflow-hidden bg-white text-left"
                      >
                        <div className="relative flex h-36 items-center justify-center overflow-hidden bg-app-panel">
                          {spot.firstimage ? (
                            <img
                              src={spot.firstimage}
                              alt={shownName(spot.title)}
                              className="h-full w-full object-cover"
                              loading="lazy"
                            />
                          ) : (
                            <Compass
                              size={28}
                              className="text-app-text-muted opacity-30"
                              aria-hidden
                            />
                          )}
                        </div>
                        <div className="p-4">
                          <h4 className="truncate text-base font-bold text-app-text group-hover:text-brand-blue">
                            {shownName(spot.title)}
                          </h4>
                        </div>
                      </SquircleSurface>
                    ))}
                  </ScrollHintRow>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* 장소를 기준으로 찾은 결과만 보여준다 — 근처에 걷기길이 없으면 빈 영역도 만들지 않는다. */}
      {walkingCourses.length > 0 && (
        <section>
          <SectionHeading title={t('routeNearbyTrails')} />
          <div className="space-y-3">
            {walkingCourses.slice(0, 3).map((course, index) => (
              <WalkingCourseCard key={course.crsIdx ?? index} course={course} />
            ))}
          </div>
        </section>
      )}
    </>
  );
}
