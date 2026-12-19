import { ChevronRight, Newspaper } from 'lucide-react';

/** 홈 입구 카드 «오늘의 성지 소식» — 팝업을 닫은 뒤 다시 여는 곳(사장님 2026-12-14, 안 A). 한국어 화면에서만. */
export function ShrineNewsEntry({
  newsCount,
  scheduleCount,
  headlines = [],
  onOpen,
}: {
  newsCount: number;
  scheduleCount: number;
  /** 카드 안에 바로 보일 소식 제목(최대 2줄) — 눌러서 열지 않아도 내용이 보이게(사장님 2026-12-19) */
  headlines?: string[];
  onOpen: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onOpen}
      id="entry-shrine-news"
      className="mt-2.5 flex w-full items-center gap-4 rounded-xl bg-[#8b2e2e] px-4 py-4 text-left text-white shadow-md transition-transform active:scale-[0.99]"
    >
      <span
        className="flex h-14 w-14 shrink-0 items-center justify-center rounded-lg bg-white/15"
        aria-hidden
      >
        <Newspaper size={28} aria-hidden />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-bold text-[#f6d3c4]">
          새 소식 {newsCount} · 일정 {scheduleCount}
        </span>
        <span className="mt-0.5 block font-display text-xl leading-tight">오늘의 성지 소식</span>
        {headlines.length > 0 ? (
          <span className="mt-1 block space-y-0.5 text-sm text-white/90">
            {headlines.slice(0, 2).map((h) => (
              <span key={h} className="block truncate">
                · {h}
              </span>
            ))}
          </span>
        ) : (
          <span className="mt-1 block text-sm text-white/90">
            주교회의·가톨릭 신문 원문에서 확인한 소식
          </span>
        )}
      </span>
      <ChevronRight size={22} aria-hidden className="shrink-0" />
    </button>
  );
}
