import { Link } from 'react-router-dom';
import { PageContainer } from '@/shared/components/ui/PageContainer';

/** 홈 화면의 성탄 카드 입구(한국어 화면에서만 보인다, 2026-12-22). */
export function ChristmasBanner() {
  return (
    <PageContainer>
      <Link
        to="/christmas?from=home"
        className="mt-4 flex min-h-16 items-center gap-3 rounded-xl bg-[#14234d] px-4 py-3 text-white"
      >
        <span aria-hidden="true" className="text-3xl">
          🎄
        </span>
        <span className="flex-1 text-base leading-snug">
          <b className="block">성탄 카드 보내기</b>
          <span className="text-sm text-[#cfd8f0]">
            트리에 기도를 적어 선물상자에 담아 보내세요
          </span>
        </span>
        <span aria-hidden="true">›</span>
      </Link>
    </PageContainer>
  );
}
