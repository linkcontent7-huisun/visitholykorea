// avoid-ai-design-ignore: I3 — «→ 더 보기» 는 사장님이 요청한 모양(2026-12-24)
import { ArrowRight } from 'lucide-react';
import { useSettings } from '@/shared/i18n/use-settings';

/**
 * 홈의 «소식 · 세례명 · 퀴즈» 세 입구 — 같은 크기 사진 카드 3장(사장님 2026-12-24, 메타 홈 참고).
 * 흰 바탕에 사진을 위쪽에 꽉 채우고, 아래에는 제목 한 줄과 «→ 더 보기» 만 둔다.
 * 사진은 저장소에 이미 있는 성지 사진(홈 맨 위 슬라이드와 같은 파일)만 쓴다.
 * 폰은 옆으로 밀어 보는 한 줄, md 부터는 나란히 편다. 소식 카드는 한국어 화면에서만 나온다.
 */
export interface FeatureCard {
  id: string;
  photo: string;
  title: string;
  /** 0 이면 숨긴다 — «새 소식 0» 은 업데이트 안 되는 사이트처럼 보인다 */
  badge?: string;
  onOpen: () => void;
}

export function HomeFeatureCards({ cards }: { cards: FeatureCard[] }) {
  const { t } = useSettings();
  if (cards.length === 0) return null;
  return (
    <ul
      className="no-scrollbar -mx-3 mt-5 flex snap-x snap-mandatory scroll-pl-3 gap-3 overflow-x-auto px-3 md:mx-0 md:grid md:overflow-visible md:px-0 lg:gap-5"
      style={{ gridTemplateColumns: `repeat(${cards.length}, minmax(0, 1fr))` }}
    >
      {cards.map((c) => (
        <li key={c.id} className="w-[72%] shrink-0 snap-start md:w-auto">
          <button
            type="button"
            onClick={c.onOpen}
            id={c.id}
            className="group block w-full text-left transition-transform active:scale-[0.99]"
          >
            <span className="relative block aspect-[4/3] overflow-hidden rounded-2xl bg-app-panel">
              <img
                src={c.photo}
                alt=""
                loading="lazy"
                decoding="async"
                className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
              {c.badge && (
                <span className="absolute left-3 top-3 rounded-full bg-white px-2.5 py-1 text-xs font-bold text-brand-blue">
                  {c.badge}
                </span>
              )}
            </span>
            <span className="mt-3 block font-display text-xl font-bold leading-snug text-app-text">
              {c.title}
            </span>
            <span className="mt-1 inline-flex items-center gap-1 text-sm font-bold text-brand-blue">
              <ArrowRight size={16} aria-hidden />
              {t('homeCardMore')}
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}
