import { useQuery } from '@tanstack/react-query';
import { queryKeys } from '@/shared/api/query-keys';
import { fetchSitePhotos } from '../api/site-photos.repository';

/** 성지 「사진 모음」 — 대표 사진 밖의 사진들(장소 이름 포함) */
export function useSitePhotos(siteId: string | undefined) {
  return useQuery({
    queryKey: queryKeys.sites.photos(siteId ?? ''),
    queryFn: () => fetchSitePhotos(siteId!),
    enabled: Boolean(siteId),
    staleTime: 1000 * 60 * 5,
  });
}
