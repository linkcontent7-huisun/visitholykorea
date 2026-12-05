import { ChevronRight, User } from 'lucide-react';
import { useSiteNotes } from '@/features/passport/hooks/use-stamps';
import { SPEECH_LOCALE } from '@/shared/i18n/dictionary';
import { useSettings } from '@/shared/i18n/use-settings';

/**
 * 「순례자 후기」 미리 보기 — 성지 이야기 바로 아래(사장님 2026-12-05: 「개인이 남긴 사진·후기를
 * 소개 창에서 후기로 보이게」). 순례 기록 칸(SiteNotesSection)과 같은 공개 기록(site_visit_notes,
 * 익명·숨김 제외)을 가로로 넘겨 보이고, 누르면 아래 순례 기록 칸으로 내려간다. 후기가 없으면 아무것도 안 그린다.
 */
export function PilgrimReviewsPeek({
  siteId,
  onOpenAll,
}: {
  siteId: string;
  onOpenAll: () => void;
}) {
  const { t, language } = useSettings();
  const { data: notes = [] } = useSiteNotes(siteId, 6);
  const shown = notes.filter((n) => n.note || n.photos.length > 0 || n.photoUrl).slice(0, 6);
  if (shown.length === 0) return null;

  return (
    <section aria-labelledby="pilgrim-reviews-peek" className="mb-6">
      <div className="mb-3 flex items-end justify-between gap-3">
        <h3 id="pilgrim-reviews-peek" className="text-lg font-bold text-app-text">
          {t('pilgrimReviewsPeekTitle')}
        </h3>
        <button
          type="button"
          onClick={onOpenAll}
          className="flex min-h-11 items-center gap-0.5 rounded-lg px-1 text-sm font-bold text-brand-blue"
        >
          {t('reviewsShow')}
          <ChevronRight size={16} aria-hidden />
        </button>
      </div>
      <ul className="no-scrollbar -mx-1 flex snap-x gap-3 overflow-x-auto px-1 pb-1">
        {shown.map((n) => {
          const photo = n.photos[0] ?? n.photoUrl;
          return (
            <li key={n.id} className="w-60 shrink-0 snap-start">
              <button
                type="button"
                onClick={onOpenAll}
                className="flex h-full w-full flex-col overflow-hidden rounded-2xl border border-app-border bg-white text-left transition-colors hover:border-brand-blue"
              >
                {photo && (
                  <img
                    src={photo}
                    alt={t('pilgrimPhotoAlt')}
                    loading="lazy"
                    className="h-36 w-full object-cover"
                  />
                )}
                <div className="flex flex-1 flex-col gap-2 p-3">
                  {n.note && (
                    <p className="line-clamp-3 text-base leading-relaxed text-app-text">
                      &ldquo;{n.note}&rdquo;
                    </p>
                  )}
                  <p className="mt-auto flex items-center gap-1.5 text-sm text-app-text-muted">
                    <User size={14} aria-hidden />
                    {t('pilgrimDefaultName')} ·{' '}
                    {new Date(n.visitedAt).toLocaleDateString(SPEECH_LOCALE[language], {
                      month: 'long',
                      day: 'numeric',
                    })}
                  </p>
                </div>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
