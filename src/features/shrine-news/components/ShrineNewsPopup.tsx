import { AnimatePresence, motion } from 'motion/react';
import { CalendarDays, ExternalLink, Newspaper, Share2, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useModalFocus } from '@/shared/hooks/use-modal-focus';
import type { ShrineNews } from '../api/shrine-news.repository';
import { formatNewsDate } from '../lib/news-pick';

/** 늘 참고하는 곳 — 팝업 맨 아래 «참고한 곳»에 실제로 실린 출처와 함께 보인다 */
const STANDING_SOURCES = [
  { name: '한국천주교주교회의', url: 'https://cbck.or.kr' },
  { name: '가톨릭평화신문', url: 'https://news.catholic.or.kr' },
  { name: '가톨릭신문', url: 'https://www.catholictimes.org' },
];

const AUTO_MS = 7000;

interface Props {
  isOpen: boolean;
  onClose: () => void;
  news: ShrineNews[];
  schedule: ShrineNews[];
}

/**
 * 「가톨릭 성지 소식」 팝업 (사장님 결정 2026-12-14).
 * 두 장(새로 올라온 소식 · 눈여겨볼 일정)이 홈 사진처럼 저절로 넘어가고, 손으로 좌우로 넘길 수도 있다.
 * 소식 제목을 누르면 원문으로 간다. 맨 아래에 참고한 곳과 정정 연락처를 둬 «출처가 분명한 곳»으로 보이게 한다.
 * 소식은 한국어 원문이라 지금은 한국어 화면에서만 띄운다(12/10 결정: 처음엔 한국어만).
 */
export function ShrineNewsPopup({ isOpen, onClose, news, schedule }: Props) {
  const dialogRef = useModalFocus<HTMLDivElement>(isOpen, onClose);
  const cards = [
    { key: 'news', label: '새로 올라온 소식', icon: Newspaper, items: news },
    { key: 'schedule', label: '눈여겨볼 일정', icon: CalendarDays, items: schedule },
  ].filter((c) => c.items.length > 0);

  const trackRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  /** 소식 한 건의 카드 주소를 친구에게 보낸다(공유 창이 없으면 주소 복사). 받은 사람은 카드 미리보기 → 열어보기 단추로 들어온다 */
  const shareNews = async (n: ShrineNews) => {
    const url = `${window.location.origin}/api/news-card?id=${n.id}`;
    const text = `[가톨릭 성지 소식] ${n.title}`;
    try {
      if (navigator.share) return await navigator.share({ text, url });
      await navigator.clipboard.writeText(`${text} ${url}`);
      setCopiedId(n.id);
      window.setTimeout(() => setCopiedId(null), 2500);
    } catch {
      /* 공유 창을 닫은 것은 실패가 아니다 */
    }
  };

  const goTo = (i: number) => {
    const el = trackRef.current;
    if (!el) return;
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    el.scrollTo({ left: i * el.clientWidth, behavior: reduce ? 'auto' : 'smooth' });
  };

  // 저절로 넘기기 — 손을 대거나 초점이 들어오면 멈추고, 「동작 줄이기」에서는 돌리지 않는다
  useEffect(() => {
    if (!isOpen || paused || cards.length < 2) return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const id = window.setInterval(() => goTo((active + 1) % cards.length), AUTO_MS);
    return () => window.clearInterval(id);
  }, [isOpen, paused, active, cards.length]);

  const onScroll = () => {
    const el = trackRef.current;
    if (!el || el.clientWidth === 0) return;
    setActive(Math.round(el.scrollLeft / el.clientWidth));
  };

  const shownSources = Array.from(
    new Map([...news, ...schedule].map((n) => [n.sourceName, n.sourceName] as const)).values(),
  );
  const sourceList = [
    ...STANDING_SOURCES,
    ...shownSources
      .filter((s) => !STANDING_SOURCES.some((x) => x.name === s))
      .map((name) => ({ name, url: null as string | null })),
  ];

  return (
    <AnimatePresence>
      {isOpen && cards.length > 0 && (
        <div
          ref={dialogRef}
          className="fixed inset-0 z-[100] flex items-end justify-center p-0 sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label="가톨릭 성지 소식"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
          />
          <motion.div
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            className="relative flex max-h-[94dvh] w-full max-w-md flex-col rounded-t-2xl bg-[#1f2f55] p-3 sm:rounded-2xl"
          >
            <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border border-[#d9d6cc] bg-[#f4f3ef]">
              {/* 머리 */}
              <div className="relative border-b border-[#8b2e2e]/30 px-5 pb-3 pt-5">
                <button
                  type="button"
                  onClick={onClose}
                  className="absolute right-3 top-3 flex h-11 w-11 items-center justify-center rounded-full text-[#1f2f55]/70 hover:bg-[#1f2f55]/10"
                  aria-label="닫기"
                >
                  <X size={22} />
                </button>
                <p className="text-xs font-bold tracking-wide text-[#8b2e2e]">
                  VISITHOLYKOREA · 오늘의 성지 소식
                </p>
                <h2 className="mt-1 font-display text-2xl text-[#1f2f55]">가톨릭 성지 소식</h2>
                <p className="mt-1 text-sm text-[#1f2f55]/75">
                  원문을 직접 열어 확인한 소식만 싣습니다. 제목을 누르면 원문으로 이동합니다.
                </p>
                {/* 두 장 이름 — 눌러서 바로 넘어갈 수 있다 */}
                {cards.length > 1 && (
                  <div className="mt-3 flex gap-2" role="tablist" aria-label="소식 묶음">
                    {cards.map((c, i) => (
                      <button
                        key={c.key}
                        type="button"
                        role="tab"
                        aria-selected={active === i}
                        onClick={() => {
                          setPaused(true);
                          goTo(i);
                        }}
                        className={`flex min-h-10 items-center gap-1.5 rounded-full px-3 text-sm font-bold transition-colors ${
                          active === i
                            ? 'bg-[#1f2f55] text-white'
                            : 'bg-white text-[#1f2f55] ring-1 ring-[#1f2f55]/20'
                        }`}
                      >
                        <c.icon size={15} aria-hidden />
                        {c.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* 넘기는 두 장 */}
              <div
                ref={trackRef}
                onScroll={onScroll}
                onPointerDown={() => setPaused(true)}
                onMouseEnter={() => setPaused(true)}
                onMouseLeave={() => setPaused(false)}
                onFocus={() => setPaused(true)}
                className="no-scrollbar flex min-h-0 flex-1 snap-x snap-mandatory overflow-x-auto"
                id="shrine-news-track"
              >
                {cards.map((c) => (
                  <section
                    key={c.key}
                    aria-label={c.label}
                    className="w-full shrink-0 snap-start overflow-y-auto px-5 py-3"
                  >
                    <ul className="divide-y divide-[#1f2f55]/10">
                      {c.items.map((n) => (
                        <li key={n.id} className="py-3">
                          <a
                            href={n.sourceUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="group flex items-start gap-1.5 text-base font-bold leading-snug text-[#1f2f55] underline-offset-2 hover:underline"
                          >
                            <span className="min-w-0 flex-1">{n.title}</span>
                            <ExternalLink
                              size={15}
                              aria-hidden
                              className="mt-1 shrink-0 opacity-60"
                            />
                            <span className="sr-only">(원문, 새 창)</span>
                          </a>
                          <p className="mt-1 text-xs font-bold text-[#8b2e2e]">
                            {c.key === 'schedule' && n.eventStart
                              ? formatNewsDate(n.eventStart, n.eventEnd)
                              : formatNewsDate(n.publishedOn)}
                            {' · '}
                            {n.sourceName}
                          </p>
                          <p className="mt-1 line-clamp-3 text-sm leading-relaxed text-[#1f2f55]/85">
                            {n.summary}
                          </p>
                          <button
                            type="button"
                            onClick={() => void shareNews(n)}
                            className="mt-2 inline-flex min-h-11 items-center gap-1.5 rounded-full border border-[#1f2f55]/25 px-3 text-xs font-bold text-[#1f2f55] hover:bg-[#1f2f55]/10"
                          >
                            <Share2 size={14} aria-hidden />
                            {copiedId === n.id ? '주소를 복사했어요' : '친구에게 공유'}
                          </button>
                        </li>
                      ))}
                    </ul>
                  </section>
                ))}
              </div>

              {/* 넘김 점 + 참고한 곳 */}
              <div className="border-t border-[#1f2f55]/10 px-5 pb-4 pt-3">
                {cards.length > 1 && (
                  <div className="mb-2 flex justify-center gap-2" aria-hidden>
                    {cards.map((c, i) => (
                      <span
                        key={c.key}
                        className={`h-2 rounded-full transition-all ${active === i ? 'w-5 bg-[#1f2f55]' : 'w-2 bg-[#1f2f55]/25'}`}
                      />
                    ))}
                  </div>
                )}
                <p className="text-xs font-bold text-[#1f2f55]">참고한 곳</p>
                <p className="mt-1 text-xs leading-relaxed text-[#1f2f55]/75">
                  {sourceList.map((s, i) => (
                    <span key={s.name}>
                      {i > 0 && ' · '}
                      {s.url ? (
                        <a
                          href={s.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="underline underline-offset-2"
                        >
                          {s.name}
                        </a>
                      ) : (
                        s.name
                      )}
                    </span>
                  ))}
                </p>
                <p className="mt-1.5 text-[11px] leading-relaxed text-[#1f2f55]/60">
                  요약은 비지트홀리코리아가 원문을 읽고 쓴 것입니다. 날짜·시간은 원문에서 한 번 더
                  확인해 주세요. 잘못된 내용은 visitholykorea@gmail.com 으로 알려 주시면 바로
                  고칩니다.
                </p>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
