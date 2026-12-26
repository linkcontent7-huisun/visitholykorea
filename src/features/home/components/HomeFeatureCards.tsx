// avoid-ai-design-ignore: I3 — «→ 더 보기» 는 사장님이 요청한 모양(2026-12-24)
import { useLayoutEffect, useRef, type ReactNode } from 'react';
import { ArrowRight } from 'lucide-react';
import { useSettings } from '@/shared/i18n/use-settings';

/**
 * 홈의 «소식 · 세례명 · 퀴즈» 세 입구 — 같은 크기 사진 카드 3장(사장님 2026-12-24, 메타 홈 참고).
 * 흰 바탕에 그림 칸을 위쪽에 두고, 아래에는 제목 한 줄과 «→ 더 보기» 만 둔다.
 * 그림 칸은 처음엔 성당 사진이었으나 «내용에 어울리는 직관적인 그림»으로 바꿨다(사장님 2026-12-26) —
 * 세 장 모두 성당 사진이라 무엇을 하는 칸인지 사진만으로는 알 수 없었다. 그림은 `FeatureIllustrations`.
 * 폰은 옆으로 밀어 보는 한 줄, md 부터는 나란히 편다. 소식 카드는 한국어 화면에서만 나온다.
 */
export interface FeatureCard {
  id: string;
  /** 그림 칸에 들어갈 직접 그린 SVG(장식용 — 제목이 바로 아래 있어 읽어 줄 필요가 없다) */
  art: ReactNode;
  /** 그림 칸 바탕색 — 카드마다 다른 옅은 색으로 세 칸이 구분되게 한다 */
  tone: 'navy' | 'gold' | 'olive';
  title: string;
  /** 0 이면 숨긴다 — «새 소식 0» 은 업데이트 안 되는 사이트처럼 보인다 */
  badge?: string;
  onOpen: () => void;
}

const TONE_BG: Record<FeatureCard['tone'], string> = {
  navy: 'bg-brand-soft',
  gold: 'bg-[#f6efdc]',
  olive: 'bg-brand-olive-soft',
};

export function HomeFeatureCards({ cards }: { cards: FeatureCard[] }) {
  const { t } = useSettings();
  const listRef = useRef<HTMLUListElement>(null);
  const firstId = cards[0]?.id;
  // 소식 카드는 소식을 받아 온 뒤에 맨 앞에 끼어든다. 폰의 옆으로 밀기 줄(snap)은 그때 보던 세례명 카드에
  // 자리를 붙잡아 두어, 소식 카드가 왼쪽 화면 밖으로 밀려나 보이지 않았다(2026-12-26 실측: scrollLeft 274).
  // 맨 앞 카드가 바뀌면 줄을 처음으로 되돌린다 — 사용자가 직접 민 위치는 건드리지 않는다.
  useLayoutEffect(() => {
    if (listRef.current) listRef.current.scrollLeft = 0;
  }, [firstId]);
  if (cards.length === 0) return null;
  return (
    <ul
      ref={listRef}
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
            <span
              className={`relative flex aspect-[4/3] items-center justify-center overflow-hidden rounded-2xl ${TONE_BG[c.tone]}`}
            >
              <span className="block h-[86%] w-[86%] transition-transform duration-500 group-hover:scale-105 [&>svg]:h-full [&>svg]:w-full">
                {c.art}
              </span>
              {c.badge && (
                <span className="absolute left-3 top-3 rounded-full bg-white px-2.5 py-1 text-xs font-bold text-brand-blue shadow-sm">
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
