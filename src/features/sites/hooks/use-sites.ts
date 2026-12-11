import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';
import { queryKeys } from '@/shared/api/query-keys';
import { FALLBACK_CHAIN, type Language } from '@/shared/i18n/dictionary';
import { useSettings } from '@/shared/i18n/use-settings';
import type { HolySite } from '@/shared/types/domain';
import {
  fetchSiteById,
  fetchSites,
  fetchSitesByDiocese,
  fetchSitesInSameDiocese,
  searchSites,
} from '../api/holy-sites.repository';
import { fetchSiteListTranslations } from '../api/site-translations.repository';

/** 성지 목록. 자체 큐레이션 데이터라 자주 바뀌지 않으므로 staleTime 을 길게 둔다. */
export function useSites(options: { limit?: number; withImageOnly?: boolean } = {}) {
  return useQuery({
    queryKey: queryKeys.sites.list(options),
    queryFn: () => fetchSites(options),
    staleTime: 1000 * 60 * 10,
  });
}

export function useSite(id: string | undefined) {
  return useQuery({
    queryKey: queryKeys.sites.detail(id ?? ''),
    queryFn: () => fetchSiteById(id!),
    enabled: Boolean(id),
    staleTime: 1000 * 60 * 10,
  });
}

export function useSitesByDiocese(diocese: string | null, category?: string) {
  return useQuery({
    queryKey: queryKeys.sites.byDiocese(diocese ?? '', category),
    queryFn: () => fetchSitesByDiocese(diocese!, category),
    enabled: Boolean(diocese),
    staleTime: 1000 * 60 * 10,
  });
}

export function useSitesInSameDiocese(diocese: string | undefined, excludeId: string | undefined) {
  return useQuery({
    queryKey: [...queryKeys.sites.byDiocese(diocese ?? '', 'nearby'), excludeId],
    queryFn: () => fetchSitesInSameDiocese(diocese!, excludeId!),
    enabled: Boolean(diocese && excludeId),
    staleTime: 1000 * 60 * 10,
  });
}

/** 검색어 입력마다 호출되지 않도록 호출부에서 디바운스된 값을 넘긴다. */
export function useSiteSearch(term: string) {
  return useQuery({
    queryKey: queryKeys.sites.search(term),
    queryFn: () => searchSites(term),
    enabled: term.trim().length > 0,
    staleTime: 1000 * 60,
  });
}

/**
 * 목록·카드 화면의 성지 이름을 현재 언어로 덮어씌운다.
 *
 * 성지 상세(`useTranslatedSite`)는 성지 1곳의 설명·역사까지 번역하지만, 카드가
 * 여러 개 늘어서는 화면(홈 그리드·검색 결과·탐색·지도)에서 그 훅을 카드마다 부르면
 * 조회가 카드 수만큼 늘어난다. 여기는 보이는 성지 전체의 이름만 한 번의 조회로
 * 받아 온다. 번역이 없는 성지는 원문 이름(한국어)이 그대로 남는다 — 빈 이름보다 낫다.
 */
/** 성지 이름·주소 번역 조회 설정 — 화면과 미리 받기(app/providers/TranslationsPrefetch)가 같은 캐시를 쓴다 */
export function siteNameTranslationsQuery(language: Language) {
  const wanted =
    language === 'ko' ? [] : [language, ...FALLBACK_CHAIN[language]].filter((l) => l !== 'ko');
  return {
    queryKey: queryKeys.sites.allNameTranslations(language),
    queryFn: () => fetchSiteListTranslations(null, wanted),
    enabled: wanted.length > 0,
    staleTime: 1000 * 60 * 30,
  };
}

export function useLocalizedSites<T extends Pick<HolySite, 'id' | 'name'> & { location?: string }>(
  sites: T[] | undefined,
): T[] {
  const { language } = useSettings();
  // 번역은 화면의 성지 목록과 상관없이 **언어 단위로 한 번** 받는다(2026-12-11, QA #3).
  // 예전엔 목록 조회가 끝나야 id 묶음으로 번역을 물었고, 화면마다 묶음이 달라 매번 새로 물어
  // 외국어 화면에서 3.5~5.5초 동안 한국어 이름이 보였다. 이제 목록과 동시에 출발하고 화면끼리 나눠 쓴다.
  const { data: byId = {} } = useQuery(siteNameTranslationsQuery(language));

  // 외국어 화면에서는 주소도 영문(로마자) 주소로 바꾼다 — 카드에 한국어 주소만 있으면
  // 외국 순례자가 어느 도시인지조차 못 읽는다 (2026-09-12). 한국어 원 주소는
  // 상세 화면 「찾아가는 길」에 남아 택시 기사에게 보여줄 수 있다.
  return useMemo(() => {
    if (!sites || Object.keys(byId).length === 0) return sites ?? [];
    return sites.map((s) => {
      const tr = byId[s.id];
      if (!tr) return s;
      const next = { ...s };
      if (tr.name) next.name = tr.name;
      if (tr.address && typeof s.location === 'string') next.location = tr.address;
      return next;
    });
  }, [sites, byId]);
}
