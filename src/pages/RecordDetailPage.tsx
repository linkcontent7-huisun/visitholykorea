import { Calendar, MapPin, PenLine, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';

import { paths } from '@/app/routes/paths';
import { isVisitedOnAvailable } from '@/features/passport/api/stamps.repository';
import {
  useDeleteStamp,
  useMyStampById,
  useUpdateStamp,
} from '@/features/passport/hooks/use-stamps';
import { NOTE_MAX_LENGTH, normalizeNote } from '@/features/passport/lib/stamp-note';
import { BackButton } from '@/shared/components/ui/BackButton';
import { Button, ButtonLink } from '@/shared/components/ui/Button';
import { Card } from '@/shared/components/ui/Card';
import { EmptyState } from '@/shared/components/ui/EmptyState';
import { ErrorState } from '@/shared/components/ui/ErrorState';
import { LoadingSpinner } from '@/shared/components/ui/LoadingSpinner';
import { PageContainer } from '@/shared/components/ui/PageContainer';
import { PageHeader } from '@/shared/components/ui/PageHeader';
import { SPEECH_LOCALE } from '@/shared/i18n/dictionary';
import { dioceseLabel } from '@/shared/i18n/domain-labels';
import { useSettings } from '@/shared/i18n/use-settings';
import { koreaTodayIso } from '@/shared/lib/korea-date';

function formatDate(value: string, locale: string): string {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleDateString(locale, { year: 'numeric', month: 'long', day: 'numeric' });
}

/**
 * 순례 기록 한 건의 상세 — `/records/:stampId`.
 * 주소의 id 로 Supabase 에서 한 건만 읽어 보여 주고, 여기서 수정·삭제한다.
 * 수정하면 그 자리에서 새 값이 보이고(목록·상세 캐시 갱신), 삭제하면 목록으로 돌아간다.
 * 없는 id·남의 기록은 «찾을 수 없어요» 빈 상태, 조회 실패는 오류 + 다시 시도.
 */
export default function RecordDetailPage() {
  const { stampId } = useParams<{ stampId: string }>();
  const { t, language } = useSettings();
  const locale = SPEECH_LOCALE[language];
  const navigate = useNavigate();
  const { data: stamp, isLoading, isError, refetch } = useMyStampById(stampId);
  const update = useUpdateStamp();
  const remove = useDeleteStamp();

  const [editing, setEditing] = useState(false);
  const [note, setNote] = useState('');
  const [visitedOn, setVisitedOn] = useState('');
  const [error, setError] = useState<null | 'required' | 'save' | 'delete'>(null);

  if (isLoading) {
    return (
      <PageContainer width="narrow" className="min-h-page pb-16">
        <LoadingSpinner label={t('loading')} />
      </PageContainer>
    );
  }
  if (isError) {
    return (
      <PageContainer width="narrow" className="min-h-page pb-16">
        <BackButton fallbackTo={paths.records} />
        <ErrorState message={t('recordsLoadFailed')} onRetry={() => void refetch()} />
      </PageContainer>
    );
  }
  if (!stamp) {
    return (
      <PageContainer width="narrow" className="min-h-page pb-16">
        <BackButton fallbackTo={paths.records} />
        <Card padded={false}>
          <EmptyState
            role="status"
            icon={PenLine}
            title={t('recordNotFoundTitle')}
            description={t('recordNotFoundBody')}
            action={<ButtonLink to={paths.records}>{t('recordsMinimalTitle')}</ButtonLink>}
          />
        </Card>
      </PageContainer>
    );
  }

  const startEdit = () => {
    setNote(stamp.note ?? '');
    setVisitedOn(stamp.visitedOn ?? stamp.visitedAt.slice(0, 10));
    setError(null);
    setEditing(true);
  };

  const save = async () => {
    const normalized = normalizeNote(note);
    if (stamp.note != null && normalized === null) {
      setError('required');
      return;
    }
    setError(null);
    const result = await update.mutateAsync({
      stampId: stamp.stampId,
      note: normalized,
      ...(isVisitedOnAvailable() ? { visitedOn: visitedOn || null } : {}),
    });
    if (!result.success) return setError('save');
    setEditing(false);
  };

  const confirmDelete = async () => {
    if (!window.confirm(t('recordsDeleteConfirm'))) return;
    setError(null);
    const result = await remove.mutateAsync(stamp.stampId);
    if (!result.success) return setError('delete');
    navigate(paths.records, { replace: true });
  };

  return (
    <PageContainer width="narrow" className="min-h-page pb-16">
      <BackButton fallbackTo={paths.records} />
      <PageHeader title={stamp.siteName} />
      <Card>
        {stamp.diocese && (
          <p className="flex items-center gap-1 text-sm text-app-text-muted">
            <MapPin size={14} aria-hidden />
            {dioceseLabel(stamp.diocese, language)}
          </p>
        )}
        <p className="mt-2 flex items-center gap-1.5 text-sm text-app-text-muted">
          <Calendar size={14} aria-hidden />
          {stamp.visitedOn
            ? `${t('recordsVisitedOn')} · ${formatDate(stamp.visitedOn, locale)}`
            : `${t('recordsRecordedOn')} · ${formatDate(stamp.visitedAt, locale)}`}
        </p>

        {editing ? (
          <form
            className="mt-4 space-y-3"
            onSubmit={(e) => {
              e.preventDefault();
              void save();
            }}
          >
            <label className="block text-sm font-bold text-app-text-muted">
              {t('recordsMemo')}
              <input
                type="text"
                name="note"
                maxLength={NOTE_MAX_LENGTH}
                value={note}
                aria-invalid={error === 'required' || undefined}
                aria-describedby={error ? 'record-detail-error' : undefined}
                onChange={(e) => {
                  setNote(e.target.value);
                  if (error === 'required') setError(null);
                }}
                className="mt-1 block min-h-12 w-full rounded-lg border border-app-input-border bg-white px-3 text-base text-app-text"
              />
            </label>
            {isVisitedOnAvailable() && (
              <label className="block text-sm font-bold text-app-text-muted">
                {t('recordsVisitedOn')}
                <input
                  type="date"
                  name="visitedOn"
                  value={visitedOn}
                  max={koreaTodayIso()}
                  onChange={(e) => setVisitedOn(e.target.value)}
                  className="mt-1 block min-h-12 w-full rounded-lg border border-app-input-border bg-white px-3 text-base text-app-text"
                />
              </label>
            )}
            {error && (
              <ErrorState
                inline
                id="record-detail-error"
                message={t(error === 'required' ? 'noteRequired' : 'recordsSaveFailed')}
              />
            )}
            <div className="flex gap-2">
              <Button type="submit" size="sm" disabled={update.isPending}>
                {t('recordsSave')}
              </Button>
              <Button variant="neutral" size="sm" onClick={() => setEditing(false)}>
                {t('recordsCancel')}
              </Button>
            </div>
          </form>
        ) : (
          <>
            <p className="mt-4 whitespace-pre-line text-base leading-relaxed text-app-text">
              {stamp.note}
            </p>
            {stamp.photos.length > 0 && (
              <ul className="mt-4 grid grid-cols-3 gap-2">
                {stamp.photos.map((photo) => (
                  <li key={photo.id}>
                    <img
                      src={photo.url}
                      alt=""
                      loading="lazy"
                      className="aspect-square w-full rounded-lg object-cover"
                    />
                  </li>
                ))}
              </ul>
            )}
            {error && (
              <ErrorState inline id="record-detail-error" message={t('recordsSaveFailed')} />
            )}
            <div className="mt-5 flex flex-wrap gap-2">
              <Button size="sm" onClick={startEdit} id="record-detail-edit">
                <PenLine size={16} aria-hidden />
                {t('recordsEdit')}
              </Button>
              <Button
                variant="neutral"
                size="sm"
                onClick={() => void confirmDelete()}
                disabled={remove.isPending}
                id="record-detail-delete"
              >
                <Trash2 size={16} aria-hidden />
                {t('recordsDelete')}
              </Button>
              <Link
                to={paths.siteDetail(stamp.siteId)}
                className="inline-flex min-h-11 items-center px-2 text-sm font-bold text-brand-blue"
              >
                {stamp.siteName}
              </Link>
            </div>
          </>
        )}
      </Card>
    </PageContainer>
  );
}
