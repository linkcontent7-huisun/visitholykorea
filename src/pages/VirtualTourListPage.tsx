import { ChevronRight } from 'lucide-react';
import { paths } from '@/app/routes/paths';
import { VIRTUAL_TOUR_LIST } from '@/features/virtual-tour/data/virtual-tours';
import { PageContainer } from '@/shared/components/ui/PageContainer';
import { PageHeader } from '@/shared/components/ui/PageHeader';
import { useSettings } from '@/shared/i18n/use-settings';

/**
 * 3D 가상 순례 성지 목록 — 홈의 «3D 가상 순례» 단추가 여는 화면.
 * 3D(`/visit/`)는 별도 앱이라 카드는 `<a href>` 로 페이지 전체를 이동한다.
 */
export default function VirtualTourListPage() {
  const { t } = useSettings();
  return (
    <PageContainer width="narrow" className="min-h-page pb-16">
      <PageHeader back title={t('virtualTourListTitle')} sub={t('virtualTourListSub')} />
      <ul className="space-y-3">
        {VIRTUAL_TOUR_LIST.map((item) => (
          <li key={item.space}>
            <a
              href={paths.virtualTour(item.space, 'list')}
              id={`virtual-tour-${item.space}`}
              className="group flex w-full items-stretch overflow-hidden rounded-xl bg-[#1b1814] text-white shadow-md transition-transform active:scale-[0.99]"
            >
              <span className="relative w-28 shrink-0 overflow-hidden sm:w-44" aria-hidden>
                <img
                  src={item.thumbnail}
                  alt=""
                  loading="lazy"
                  decoding="async"
                  className="h-full w-full object-cover"
                />
                <span className="absolute left-2 top-2 rounded bg-[#d4a017] px-1.5 py-0.5 text-xs font-black text-[#1b1814]">
                  3D
                </span>
              </span>
              <span className="flex min-w-0 flex-1 items-center gap-2 px-3 py-4 sm:px-4">
                <span className="min-w-0 flex-1">
                  <span className="block font-display text-lg leading-tight sm:text-xl">
                    {t(item.nameKey)}
                  </span>
                  <span className="mt-1 block text-sm text-white/85">{t(item.blurbKey)}</span>
                  <span className="mt-2 block text-sm font-bold text-[#f2c84b]">
                    {t('virtualTourListEnter')}
                  </span>
                </span>
                <ChevronRight size={22} aria-hidden className="shrink-0" />
              </span>
            </a>
          </li>
        ))}
      </ul>
      <p className="mt-4 text-center text-xs text-app-text-muted">{t('virtualTourListNote')}</p>
    </PageContainer>
  );
}
