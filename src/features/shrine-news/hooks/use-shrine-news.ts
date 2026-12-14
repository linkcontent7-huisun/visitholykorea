import { useQuery } from '@tanstack/react-query';
import { queryKeys } from '@/shared/api/query-keys';
import { fetchLatestShrineNews } from '../api/shrine-news.repository';

/** 공개된 최근 성지 소식. 하루에 몇 번 바뀌지 않으므로 30분 동안 다시 묻지 않는다. */
export function useShrineNews() {
  return useQuery({
    queryKey: queryKeys.shrineNews.latest,
    queryFn: () => fetchLatestShrineNews(),
    staleTime: 30 * 60 * 1000,
  });
}
