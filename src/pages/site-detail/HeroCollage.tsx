import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { fillPlaceholders } from '@/shared/i18n/dictionary';
import { useSettings } from '@/shared/i18n/use-settings';
import { sizedImageUrl } from '@/shared/lib/image-url';

export interface CollagePhoto {
  url: string;
  /** 사진 밑 장소 이름(이미 언어에 맞춘 것) */
  place: string | null;
  /** 출처 표기(표기할 것이 없으면 null) */
  credit: string | null;
}

/**
 * 성지 상세 맨 위 「사진 모음」(사장님 2026-12-04) — 사진 장수에 맞춰 모양이 바뀐다(사장님 12-05:
 * 「많으면 많이, 적으면 적은 대로 보기 좋게」).
 *  - 2장: 큰 사진 + 오른쪽 세로 한 장
 *  - 3장 이상: 큰 사진 + 오른쪽 작은 사진 2장(휴대폰). PC 는 4장이면 작은 3장, 5장 이상이면 작은 4장(2×2)
 *  - 칸보다 많으면 마지막 칸에 「+N」. 어느 사진이든 누르면 화면 가득 넘겨 보기(장소 이름·출처와 함께)
 * 이름·태그 글자는 SiteHero 가 큰 사진 위(왼쪽)에 얹는다.
 */
export function HeroCollage({ photos, alt }: { photos: CollagePhoto[]; alt: string }) {
  const [open, setOpen] = useState<number | null>(null);
  const n = photos.length;
  const phone = Math.min(2, n - 1); // 휴대폰 작은 칸 수
  const pc = n >= 5 ? 4 : n - 1; // PC 작은 칸 수
  const small = photos.slice(1, 1 + Math.max(phone, pc));
  const wide = n >= 4; // PC 에서 4칸 너비(큰 사진 2칸 + 작은 사진 2칸)

  return (
    <>
      <div
        className={`grid h-full w-full grid-cols-3 grid-rows-2 gap-0.5 bg-black ${wide ? 'lg:grid-cols-4' : ''}`}
      >
        <Tile photo={photos[0]!} alt={alt} big onClick={() => setOpen(0)} priority />
        {small.map((p, i) => (
          <Tile
            key={p.url}
            photo={p}
            alt={alt}
            onClick={() => setOpen(i + 1)}
            className={[
              i >= phone ? 'hidden lg:block' : '',
              n === 2 ? 'row-span-2' : '',
              n === 4 && i === 0 ? 'lg:col-span-2' : '',
            ].join(' ')}
            morePhone={i === phone - 1 ? n - 1 - phone : 0}
            morePc={i === pc - 1 ? n - 1 - pc : 0}
          />
        ))}
      </div>
      {open !== null && (
        <PhotoLightbox photos={photos} start={open} alt={alt} onClose={() => setOpen(null)} />
      )}
    </>
  );
}

function Tile({
  photo,
  alt,
  big = false,
  onClick,
  className = '',
  morePhone = 0,
  morePc = 0,
  priority = false,
}: {
  photo: CollagePhoto;
  alt: string;
  big?: boolean;
  onClick: () => void;
  className?: string;
  /** 휴대폰에서 이 칸 위에 보일 「+N」(0 이면 없음) */
  morePhone?: number;
  /** PC 에서 이 칸 위에 보일 「+N」 */
  morePc?: number;
  priority?: boolean;
}) {
  const { t } = useSettings();
  return (
    <button
      type="button"
      onClick={onClick}
      className={`relative overflow-hidden ${big ? 'col-span-2 row-span-2' : ''} ${className}`}
      aria-label={fillPlaceholders(t('photoViewLarge'), { name: photo.place ?? alt })}
    >
      <img
        src={sizedImageUrl(photo.url, big ? 960 : 480)}
        alt={photo.place ? `${alt} — ${photo.place}` : alt}
        className="h-full w-full object-cover"
        fetchPriority={priority ? 'high' : 'low'}
        loading={priority ? 'eager' : 'lazy'}
        decoding="async"
      />
      {big ? (
        <>
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-black/20" />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-2/3 bg-gradient-to-t from-black/85 via-black/45 to-transparent" />
        </>
      ) : (
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/60 to-transparent" />
      )}
      {morePhone > 0 && (
        <span className="absolute inset-0 flex items-center justify-center bg-black/45 text-2xl font-black text-white lg:hidden">
          +{morePhone}
        </span>
      )}
      {morePc > 0 && (
        <span className="absolute inset-0 hidden items-center justify-center bg-black/45 text-2xl font-black text-white lg:flex">
          +{morePc}
        </span>
      )}
      {photo.place && (
        <span
          className={`absolute rounded bg-black/45 px-2 py-0.5 text-xs font-bold text-white backdrop-blur-sm ${big ? 'right-2 top-16 lg:top-20' : 'bottom-1.5 left-1.5'}`}
        >
          {photo.place}
        </span>
      )}
      {/* 출처(CC BY 등 표기 의무) — 큰 사진은 예전처럼 오른쪽 아래 아주 작게, 작은 사진은 넘겨 보기 화면에 */}
      {big && photo.credit && (
        <span className="pointer-events-none absolute bottom-1 right-1.5 max-w-[90%] truncate rounded-sm bg-black/35 px-1.5 py-0.5 text-[0.625rem] leading-none text-white/70">
          {photo.credit}
        </span>
      )}
    </button>
  );
}

/** 화면 가득 넘겨 보기 — 밀거나 ‹ › · 키보드 ← → · Esc 로 닫기 */
export function PhotoLightbox({
  photos,
  start,
  alt,
  onClose,
}: {
  photos: CollagePhoto[];
  start: number;
  alt: string;
  onClose: () => void;
}) {
  // 아래 go() 안의 `t`(스크롤 칸)와 겹치지 않게 이름을 바꿔 받는다
  const { t: tr } = useSettings();
  const track = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(start);

  const go = useCallback(
    (i: number) => {
      const t = track.current;
      if (!t) return;
      const k = Math.max(0, Math.min(photos.length - 1, i));
      t.scrollTo({ left: k * t.clientWidth, behavior: 'smooth' });
    },
    [photos.length],
  );

  // 처음 연 사진으로 한 번만 옮긴다. 아래 키보드 효과에 같이 두면 사진이 바뀔 때마다 처음 사진으로 되돌아간다
  useEffect(() => {
    const t = track.current;
    if (t) t.scrollLeft = start * t.clientWidth;
  }, [start]);

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      else if (e.key === 'ArrowRight') go(index + 1);
      else if (e.key === 'ArrowLeft') go(index - 1);
    };
    window.addEventListener('keydown', key);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', key);
      document.body.style.overflow = prev;
    };
  }, [onClose, go, index]);

  const cur = photos[index];

  return createPortal(
    <div
      className="fixed inset-0 z-[70] flex flex-col bg-black"
      role="dialog"
      aria-modal="true"
      aria-label={fillPlaceholders(tr('photoGalleryAria'), { name: alt })}
    >
      <div className="flex items-center justify-between px-4 py-3 text-white">
        <span className="text-sm font-bold">
          {index + 1} / {photos.length}
        </span>
        <button
          type="button"
          onClick={onClose}
          aria-label={tr('close')}
          className="flex h-11 w-11 items-center justify-center rounded-full hover:bg-white/15"
        >
          <X size={26} />
        </button>
      </div>
      <div
        ref={track}
        onScroll={(e) => {
          const t = e.currentTarget;
          setIndex(Math.round(t.scrollLeft / Math.max(1, t.clientWidth)));
        }}
        className="no-scrollbar flex min-h-0 flex-1 snap-x snap-mandatory overflow-x-auto"
      >
        {photos.map((p) => (
          <div
            key={p.url}
            className="flex h-full w-full shrink-0 snap-center items-center justify-center"
          >
            <img
              src={sizedImageUrl(p.url, 1600)}
              alt={p.place ? `${alt} — ${p.place}` : alt}
              className="max-h-full max-w-full object-contain"
              loading="lazy"
              decoding="async"
            />
          </div>
        ))}
      </div>
      <div className="min-h-[4.5rem] px-5 pb-6 pt-3 text-center text-white">
        {cur?.place && <p className="text-lg font-bold">{cur.place}</p>}
        {cur?.credit && <p className="mt-1 text-xs text-white/60">{cur.credit}</p>}
      </div>
      {index > 0 && (
        <button
          type="button"
          onClick={() => go(index - 1)}
          aria-label={tr('photoPrev')}
          className="absolute left-2 top-1/2 flex h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full bg-black/40 text-white"
        >
          <ChevronLeft size={28} />
        </button>
      )}
      {index < photos.length - 1 && (
        <button
          type="button"
          onClick={() => go(index + 1)}
          aria-label={tr('photoNext')}
          className="absolute right-2 top-1/2 flex h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full bg-black/40 text-white"
        >
          <ChevronRight size={28} />
        </button>
      )}
    </div>,
    document.body,
  );
}
