import { useQuery } from '@tanstack/react-query';
import { queryKeys } from '@/shared/api/query-keys';
import type { Coordinates } from '@/shared/types/domain';
import { FALLBACK_CHAIN, type Language } from '@/shared/i18n/dictionary';
import {
  fetchDirectoryTranslation,
  fetchNearbyDirectory,
  searchDirectory,
} from '../api/directory.repository';

/**
 * 주변 본당·공소·피정의집. 자체 데이터라 하루 캐시해도 된다.
 * 기본값(반경 5km·5곳)은 성지 상세의 "주변 본당" 카드용. 시·도 랜딩처럼
 * 더 넓게 봐야 하는 화면은 radiusKm·limit 을 넘긴다.
 */
export function useNearbyDirectory(coords: Coordinates | undefined, radiusKm = 5, limit = 5) {
  const lat = coords?.lat ?? null;
  const lng = coords?.lng ?? null;

  return useQuery({
    queryKey: queryKeys.directory.nearby(lat ?? 0, lng ?? 0, radiusKm),
    queryFn: () => fetchNearbyDirectory({ lat, lng }, radiusKm, limit),
    enabled: lat != null && lng != null,
    staleTime: 1000 * 60 * 60 * 24,
  });
}

/** 검색어 입력마다 호출되지 않도록 호출부에서 디바운스된 값을 넘긴다. */
export function useDirectorySearch(term: string) {
  return useQuery({
    queryKey: queryKeys.directory.search(term),
    queryFn: () => searchDirectory(term),
    enabled: term.trim().length > 0,
    staleTime: 1000 * 60,
  });
}

/**
 * 본당 한 곳의 번역(설명·미사 시간·주보성인). 카드의 「자세히」를 펼쳤을 때만 받는다 —
 * 목록 전체를 미리 받으면 대부분 안 펼치는 카드 때문에 요청만 는다. 한국어 화면은 부르지 않는다.
 */
export function useDirectoryTranslation(id: string, language: Language, enabled: boolean) {
  const wanted = [language, ...FALLBACK_CHAIN[language]].filter((l) => l !== 'ko');
  return useQuery({
    queryKey: queryKeys.directory.translation(id, language),
    queryFn: () => fetchDirectoryTranslation(id, wanted),
    enabled: enabled && wanted.length > 0,
    staleTime: 1000 * 60 * 60 * 24,
  });
}
