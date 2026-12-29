import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { paths } from '@/app/routes/paths';
import { ChristmasBanner } from '@/features/christmas-card/ChristmasBanner';
import { fetchSeasonCardTotal } from '@/features/counters/counters.repository';
import { PageContainer } from '@/shared/components/ui/PageContainer';
import { useSettings } from '@/shared/i18n/use-settings';
import { SheepIcon } from './Sheep';
import { cardSeason } from './season';

/**
 * 홈의 계절 카드 입구 (2026-12-27). 한국 날짜로 바뀐다(season.ts).
 * - 12월: 성탄 카드(예전 그대로 — 한국어 화면에서만)
 * - 새해 카드 시작일(2027년 카드는 12/27, 배포하면 바로) ~ 설 연휴: 근하신년 새해 인사카드(6개 언어 모두)
 * - 그 밖: 아무것도 안 그린다
 */
export function SeasonCardBanner() {
  const { language } = useSettings();
  const season = cardSeason();
  if (season === 'christmas') return language === 'ko' ? <ChristmasBanner /> : null;
  if (season === 'newyear') return <NewYearBanner />;
  return null;
}

export function NewYearBanner() {
  const { t, language } = useSettings();
  // 관리자에게만(또는 공개 스위치를 켠 뒤 모두에게) 숫자가 온다. 아니면 null 이라 숫자를 안 그린다.
  const { data: total } = useQuery({
    queryKey: ['counters', 'season-total', 'newyear_card'],
    queryFn: () => fetchSeasonCardTotal('newyear_card'),
    staleTime: 60_000,
  });
  return (
    <PageContainer>
      <Link
        to={`${paths.newYear}?from=home`}
        id="home-newyear-card"
        className="mt-4 flex min-h-16 items-center gap-3 rounded-xl border border-[#f3cdbf] bg-gradient-to-r from-[#fff6ea] to-[#ffe4dc] px-4 py-3 text-[#3b2a20]"
      >
        {/* 2027 정미년(양띠) — 성탄 입구의 트리 자리에 아기 양(사장님 2026-12-27). 12-27 저녁: 남색 대신 크림·연분홍 */}
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-white ring-1 ring-[#f3cdbf]">
          <SheepIcon className="h-11 w-11" />
        </span>
        <span className="min-w-0 flex-1 text-base leading-snug">
          <b className="block">{t('nyBannerTitle')}</b>
          <span className="text-sm text-[#8a5a48]">{t('nyBannerSub')}</span>
        </span>
        {total != null && (
          <span className="shrink-0 text-right text-xs leading-tight text-[#8a5a48]">
            <b className="block text-lg text-[#e9503d]">
              {total.toLocaleString(language === 'ko' ? 'ko-KR' : language)}
            </b>
            {t('nyBannerCount')}
          </span>
        )}
        <span aria-hidden="true" className="text-[#e9503d]">
          ›
        </span>
      </Link>
    </PageContainer>
  );
}
