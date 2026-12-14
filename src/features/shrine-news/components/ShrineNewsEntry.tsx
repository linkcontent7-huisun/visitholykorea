import { ChevronRight, Newspaper } from 'lucide-react';

/** 홈 입구 카드 «오늘의 성지 소식» — 팝업을 닫은 뒤 다시 여는 곳(사장님 2026-12-14, 안 A). 한국어 화면에서만. */
export function ShrineNewsEntry({
  newsCount,
  scheduleCount,
  onOpen,
}: {
  newsCount: number;
  scheduleCount: number;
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
        <span className="mt-1 block text-sm text-white/90">
          주교회의·가톨릭 신문 원문에서 확인한 소식
        </span>
      </span>
      <ChevronRight size={22} aria-hidden className="shrink-0" />
    </button>
  );
}
