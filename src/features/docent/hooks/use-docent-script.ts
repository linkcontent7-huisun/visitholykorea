import { useQuery } from '@tanstack/react-query';
import { queryKeys } from '@/shared/api/query-keys';
import {
  fetchDocentScripts,
  fetchDocentSiteIds,
  type DocentSiteScripts,
} from '../api/docent.repository';

/**
 * DB 도슨트 원고. 원고는 며칠에 한 번 바뀌는 자체 데이터라 길게 캐시한다(TourAPI 응답이 아니다).
 * 실패하면 undefined — 화면은 저장소 JSON 폴백(`getDocentScript`)으로 간다.
 */
export function useDocentScripts(siteId: string | undefined): DocentSiteScripts | undefined {
  const { data } = useQuery({
    queryKey: queryKeys.docent.script(siteId ?? ''),
    queryFn: () => fetchDocentScripts(siteId!),
    enabled: Boolean(siteId),
    staleTime: 60 * 60 * 1000,
    gcTime: 24 * 60 * 60 * 1000,
  });
  return data;
}

/**
 * DB 원고를 아직 받는 중인가. 받는 동안 저장소 JSON(영어 중심) 원고로 대신 보이면
 * 프랑스어·포르투갈어·이탈리아어 화면에 영어 장 제목이 잠깐 보였다(2026-12-11 QA #3-1).
 * 같은 queryKey 라 조회는 한 번만 나간다.
 */
export function useDocentScriptsPending(siteId: string | undefined): boolean {
  const { isPending } = useQuery({
    queryKey: queryKeys.docent.script(siteId ?? ''),
    queryFn: () => fetchDocentScripts(siteId!),
    enabled: Boolean(siteId),
    staleTime: 60 * 60 * 1000,
    gcTime: 24 * 60 * 60 * 1000,
  });
  return Boolean(siteId) && isPending;
}

/** 지점 원고가 있는 성지 id 집합. 목록 카드가 공유하므로 한 번만 받는다. */
export function useDocentSiteIds(): Set<string> | undefined {
  const { data } = useQuery({
    queryKey: queryKeys.docent.siteIds,
    queryFn: fetchDocentSiteIds,
    staleTime: 60 * 60 * 1000,
    gcTime: 24 * 60 * 60 * 1000,
  });
  return data;
}
