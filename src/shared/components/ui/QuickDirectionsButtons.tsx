import { Navigation } from 'lucide-react';
import type { MouseEvent } from 'react';
import { useSettings } from '@/shared/i18n/use-settings';
import { buildMapLinks, type Destination, type MapLink } from '@/shared/lib/map-links';

/**
 * 목록 행(검색 결과·지역 랜딩·주변 본당 카드·나침반 결과)에서 쓰는 길찾기 버튼 묶음.
 *
 * 카카오맵만 있어서 안드로이드가 아닌 사람이 막힌다는 실기기 피드백(2026-09-08)
 * 으로, 하나로 줄이지 않고 `buildMapLinks` 가 주는 카카오맵·티맵·네이버지도·구글지도(실사용
 * 순) 전부를 보여준다. 성지 상세의 `DirectionsCard` 와 같은 데이터(`buildMapLinks`)를
 * 쓰므로 목록에서 보이는 순서와 상세 화면의 순서가 어긋나지 않는다. 전부 새 탭 실제
 * URL 로 열리는 진짜 길찾기다 — 자리표시자가 아니다.
 */
export function QuickDirectionsButtons({
  destination,
  siteName,
  naverFirst = false,
}: {
  destination: Destination;
  /** 접근성 라벨에 쓸 이름. destination.name 과 같을 때가 많지만 호출부가 명시한다. */
  siteName: string;
  /** 네이버지도를 맨 앞으로(성지 상세 주변 성당 — 사장님 2026-12-05). 나머지 순서는 그대로 */
  naverFirst?: boolean;
}) {
  const { t, language } = useSettings();
  const all = buildMapLinks(destination, language === 'ko');
  const links = naverFirst
    ? [...all.filter((l) => l.provider === 'naver'), ...all.filter((l) => l.provider !== 'naver')]
    : all;

  /**
   * iOS 에서 앱 스킴이 있는 링크(네이버지도): 앱을 먼저 열어 보고, 1.5초 뒤에도
   * 이 화면이 그대로 보이면 앱이 없는 것이므로 웹 지도(href)로 간다.
   * 앱이 열리면 화면이 가려져(hidden) 타이머가 아무것도 안 한다 — 네이버 공식 가이드 방식.
   */
  const openWithAppFirst = (link: MapLink) => (event: MouseEvent<HTMLAnchorElement>) => {
    if (!link.appUrl) return;
    event.preventDefault();
    const fallback = link.url;
    window.location.href = link.appUrl;
    window.setTimeout(() => {
      if (!document.hidden) window.location.href = fallback;
    }, 1500);
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      {links.map((link) => (
        <a
          key={link.provider}
          href={link.url}
          target="_blank"
          rel="noopener noreferrer"
          onClick={link.appUrl ? openWithAppFirst(link) : undefined}
          aria-label={`${siteName} — ${link.label} ${t('directions')}`}
          title={`${link.label} — ${t(link.noteKey)}`}
          className="inline-flex min-h-10 items-center gap-1 rounded-lg bg-app-panel px-3 text-sm font-bold text-brand-blue transition-colors hover:bg-brand-soft"
        >
          <Navigation size={14} aria-hidden />
          {link.label}
        </a>
      ))}
    </div>
  );
}
