import { Link } from 'react-router-dom';
import { Box, CalendarHeart, Footprints, Search } from 'lucide-react';
import { paths } from '@/app/routes/paths';
import { MichaelIcon } from '@/shared/components/icons/MichaelIcon';
import { useSettings } from '@/shared/i18n/use-settings';
import { HOME_VIRTUAL_TOUR } from '@/features/virtual-tour/data/virtual-tours';

/**
 * 홈 바로가기 한 줄(사장님 2026-12-19) — 큰 카드 4개(3D·성지 찾기·미카엘·일정)를 아이콘 한 줄로 줄여
 * 첫 화면에서 «무엇이 있는지»가 한눈에 보이게 한다. 각 칸 id 는 예전 카드의 id 를 이어 쓴다.
 */
export function HomeQuickLinks({ onOpenAi }: { onOpenAi: () => void }) {
  const { t } = useSettings();
  // 글자색·바탕은 칸마다 따로 준다(3D 칸은 어두운 바탕 — 한 클래스에 두 색을 섞으면 뒤엣것이 이기지 않는다)
  const base =
    'flex h-full min-h-[84px] w-full flex-col items-center justify-start gap-1.5 rounded-xl border px-1 py-2.5 text-center text-[0.75rem] font-bold leading-tight break-keep transition-colors active:scale-[0.98] sm:text-[0.8125rem]';
  const cell = `${base} border-app-border bg-white text-app-text hover:border-brand-blue`;
  const icon = 'flex h-9 w-9 items-center justify-center rounded-lg bg-brand-soft text-brand-blue';

  return (
    <div>
      <ul className="grid grid-cols-5 items-stretch gap-2">
        <li className="flex">
          <Link to={paths.search} id="entry-search" className={cell}>
            <span className={icon} aria-hidden>
              <Search size={20} />
            </span>
            {t('findShrines')}
          </Link>
        </li>
        <li className="flex">
          <button type="button" onClick={onOpenAi} id="entry-ai-guide" className={cell}>
            <span className={icon} aria-hidden>
              <MichaelIcon size={20} />
            </span>
            {t('aiGuideQuickLabel')}
          </button>
        </li>
        <li className="flex">
          <Link to={paths.compass} id="plan-entry" className={cell}>
            <span className={icon} aria-hidden>
              <CalendarHeart size={20} />
            </span>
            {t('compassTitle')}
          </Link>
        </li>
        <li className="flex">
          <Link to={paths.routes} id="entry-routes" className={cell}>
            <span className={icon} aria-hidden>
              <Footprints size={20} />
            </span>
            {t('routesTitle')}
          </Link>
        </li>
        <li className="flex">
          <a
            href={paths.virtualTour(HOME_VIRTUAL_TOUR.space, 'home')}
            id="entry-virtual-tour"
            className={`${base} border-[#d4a017] bg-[#1b1814] text-white hover:border-[#f2c84b]`}
          >
            <span
              className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#d4a017] text-[#1b1814]"
              aria-hidden
            >
              <Box size={20} />
            </span>
            {t('virtualTourHomeShort')}
          </a>
        </li>
      </ul>
      {/* 3D 는 실측 복제가 아닌 시범 모델 — 카드가 줄어도 이 안내는 남긴다 */}
      <p className="mt-1.5 text-center text-xs text-app-text-muted">{t('virtualTourNote')}</p>
    </div>
  );
}
