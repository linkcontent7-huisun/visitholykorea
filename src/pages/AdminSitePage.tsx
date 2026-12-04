import { Camera, ChevronLeft, History, RotateCcw, Save } from 'lucide-react';
import { useEffect, useState, type ChangeEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import { paths } from '@/app/routes/paths';
import { AdminGate } from '@/features/admin/components/AdminGate';
import { SiteGalleryEditor } from '@/features/admin/components/SiteGalleryEditor';
import {
  useRevertSite,
  useSiteDraft,
  useSiteRevisions,
  useUpdateSite,
  useUploadSitePhoto,
} from '@/features/admin/hooks/use-admin';
import type { AdminSitePatch } from '@/features/admin/api/admin.repository';
import { LoadingSpinner } from '@/shared/components/ui/LoadingSpinner';
import { shrinkPhoto } from '@/shared/lib/photo';

/** 직접 찍은 사진의 기본 출처 표기. CC 사진을 올릴 때는 손으로 고친다. */
const OWN_PHOTO = { source: '직접 촬영', license: '자체 보유' };

/**
 * 성지 1곳 편집 — 사진 교체와 글 수정.
 *
 * 휴대폰을 앞세운 화면이다. 성지에 가서 찍은 사진을 그 자리에서 바꾸는 것이
 * 이 화면의 존재 이유이므로, 사진이 맨 위에 있고 카메라가 바로 열린다.
 */
export default function AdminSitePage() {
  return (
    <AdminGate>
      <SiteEditor />
    </AdminGate>
  );
}

function SiteEditor() {
  const { siteId } = useParams<{ siteId: string }>();
  const { data: draft, isLoading, error } = useSiteDraft(siteId);
  const { data: revisions } = useSiteRevisions(siteId);

  const update = useUpdateSite(siteId ?? '');
  const upload = useUploadSitePhoto(siteId ?? '');
  const revert = useRevertSite(siteId ?? '');

  const [form, setForm] = useState<AdminSitePatch | null>(null);
  const [pickedPhoto, setPickedPhoto] = useState<{ blob: Blob; preview: string } | null>(null);
  const [message, setMessage] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);

  // 서버에서 받은 값으로 입력칸을 채운다. 저장 후 다시 받아도 같은 값이라 덮어써도 안전하다.
  useEffect(() => {
    if (!draft) return;
    setForm({
      name: draft.name,
      location: draft.location,
      description: draft.description,
      history: draft.history,
      image_source: draft.imageSource,
      image_license: draft.imageLicense,
      phone: draft.phone,
      homepage_url: draft.homepageUrl,
      fax: draft.fax,
      seo_title: draft.seoTitle,
      seo_description: draft.seoDescription,
      nearby_attractions: draft.nearbyAttractions,
      nearby_lodging: draft.nearbyLodging,
      mass_times: draft.massTimes,
      mass_times_source: draft.massTimesSource,
      mass_times_checked_on: draft.massTimesCheckedOn,
      mass_times_confirmed: draft.massTimesConfirmed,
    });
  }, [draft]);

  // 미리보기용 임시 주소는 화면을 떠날 때 반드시 놓아준다(메모리 누수).
  useEffect(() => {
    return () => {
      if (pickedPhoto) URL.revokeObjectURL(pickedPhoto.preview);
    };
  }, [pickedPhoto]);

  if (isLoading || !form) return <LoadingSpinner />;
  if (error || !draft) {
    return <p className="px-6 py-20 text-center font-bold text-red-500">성지를 찾지 못했습니다.</p>;
  }

  const set = (key: Exclude<keyof AdminSitePatch, 'mass_times_confirmed'>, value: string) =>
    setForm((prev) => (prev ? { ...prev, [key]: value } : prev));
  // 「확인했어요」를 누르면 확인한 날을 오늘로 채운다 — 「○월 ○일 기준」이 이 날짜로 보인다
  const confirmMass = (checked: boolean) =>
    setForm((prev) =>
      prev
        ? {
            ...prev,
            mass_times_confirmed: checked,
            mass_times_checked_on: checked ? todayKey() : prev.mass_times_checked_on,
          }
        : prev,
    );

  const handlePick = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = ''; // 같은 파일을 다시 골라도 change 가 나게 비워 둔다
    if (!file) return;
    const blob = await shrinkPhoto(file);
    if (pickedPhoto) URL.revokeObjectURL(pickedPhoto.preview);
    setPickedPhoto({ blob, preview: URL.createObjectURL(blob) });
    setMessage(null);
  };

  const handleUpload = () => {
    if (!pickedPhoto) return;
    upload.mutate(
      {
        photo: pickedPhoto.blob,
        source: form.image_source.trim() || OWN_PHOTO.source,
        license: form.image_license.trim() || OWN_PHOTO.license,
      },
      {
        onSuccess: (result) => {
          if (!result.success) {
            setMessage({ kind: 'error', text: result.error ?? '사진을 바꾸지 못했습니다.' });
            return;
          }
          URL.revokeObjectURL(pickedPhoto.preview);
          setPickedPhoto(null);
          setMessage({ kind: 'ok', text: '대표 사진을 바꿨습니다.' });
        },
      },
    );
  };

  const handleSave = () => {
    update.mutate(form, {
      onSuccess: (result) => {
        setMessage(
          result.success
            ? { kind: 'ok', text: '저장했습니다.' }
            : { kind: 'error', text: result.error ?? '저장하지 못했습니다.' },
        );
      },
    });
  };

  return (
    <div className="mx-auto min-h-screen max-w-3xl bg-slate-50 pb-32">
      <header className="sticky top-0 z-10 flex items-center gap-2 border-b border-slate-200 bg-white px-3 py-3">
        <Link to={paths.admin} className="p-2 text-slate-700" aria-label="목록으로">
          <ChevronLeft size={24} />
        </Link>
        <div className="min-w-0">
          <h1 className="truncate text-base font-black text-slate-900">{draft.name}</h1>
          <p className="text-xs font-bold text-slate-400">{draft.diocese || '교구 미상'}</p>
        </div>
      </header>

      <div className="flex flex-col gap-5 px-5 py-5">
        {/* 헤드라인 */}
        <section className="rounded-lg bg-white p-4 shadow-sm">
          <h2 className="mb-3 text-sm font-black text-slate-900">헤드라인</h2>
          <Field
            label="성지 이름 (목록·상세·지도·여권에 그대로 뜸)"
            value={form.name}
            onChange={(v) => set('name', v)}
          />
          <Field
            label="검색·공유 제목 (비우면 성지 이름을 씀)"
            value={form.seo_title}
            onChange={(v) => set('seo_title', v)}
            placeholder="예: 절두산 순교성지 — 한강가 순교자의 언덕"
          />
          <TextArea
            label="검색·공유 한 줄 요약 (카드·검색 결과에 보이는 짧은 문장)"
            value={form.seo_description}
            onChange={(v) => set('seo_description', v)}
            rows={2}
          />
          <p className="mt-1 text-[11px] font-bold leading-relaxed text-slate-400">
            이름을 바꾸면 스탬프 문양·WYD 표시처럼 이름으로 찾는 장식이 풀릴 수 있습니다. 오타 수정
            정도만 권합니다. 영어 등 다른 언어 이름은 번역 표에 따로 있어 같이 바뀌지 않습니다.
          </p>
        </section>

        {/* 대표 사진 */}
        <section className="rounded-lg bg-white p-4 shadow-sm">
          <h2 className="mb-3 text-sm font-black text-slate-900">대표 사진</h2>

          <div className="overflow-hidden rounded-lg bg-slate-100">
            {pickedPhoto ? (
              <img
                src={pickedPhoto.preview}
                alt="새 사진 미리보기"
                className="aspect-[4/3] w-full object-cover"
              />
            ) : draft.imageUrl ? (
              <img
                src={draft.imageUrl}
                alt={`${draft.name} 대표 사진`}
                className="aspect-[4/3] w-full object-cover"
              />
            ) : (
              <div className="flex aspect-[4/3] w-full items-center justify-center text-sm font-bold text-slate-400">
                사진 없음
              </div>
            )}
          </div>

          <label className="mt-3 flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-slate-200 py-3.5 text-sm font-bold text-slate-700">
            <Camera size={18} />
            {pickedPhoto ? '다시 고르기' : '사진 찍기 · 고르기'}
            <input
              type="file"
              accept="image/*"
              // 휴대폰에서는 뒷면 카메라가 바로 열린다. PC 에서는 그냥 파일 선택이 뜬다.
              capture="environment"
              onChange={(e) => void handlePick(e)}
              className="hidden"
            />
          </label>

          {pickedPhoto && (
            <button
              onClick={handleUpload}
              disabled={upload.isPending}
              className="mt-2 w-full rounded-lg bg-slate-900 py-3.5 text-sm font-bold text-white disabled:opacity-50"
            >
              {upload.isPending ? '올리는 중…' : '이 사진으로 교체'}
            </button>
          )}

          <div className="mt-4 grid grid-cols-2 gap-2">
            <Field
              label="사진 출처 (사진 아래 작은 글씨로 표시)"
              value={form.image_source}
              onChange={(v) => set('image_source', v)}
              placeholder={OWN_PHOTO.source}
            />
            <Field
              label="이용 조건 (예: CC BY-SA 4.0)"
              value={form.image_license}
              onChange={(v) => set('image_license', v)}
              placeholder={OWN_PHOTO.license}
            />
          </div>
          <p className="mt-2 text-[11px] font-bold leading-relaxed text-slate-400">
            남의 사진(CC·공공누리)을 쓸 때는 출처와 이용 조건을 반드시 적습니다. 표기가 빠지면
            라이선스 위반입니다.
          </p>
        </section>

        {/* 사진 모음 — 사장님 2026-12-04 */}
        <SiteGalleryEditor siteId={draft.id} />

        {/* 안내 글 */}
        <section className="rounded-lg bg-white p-4 shadow-sm">
          <h2 className="mb-3 text-sm font-black text-slate-900">안내 글</h2>
          <TextArea
            label="소개글 (상세 화면 맨 위 본문)"
            value={form.description}
            onChange={(v) => set('description', v)}
            rows={4}
          />
          <TextArea
            label="역사 (상세 화면 「역사」 절)"
            value={form.history}
            onChange={(v) => set('history', v)}
            rows={8}
          />
          <p className="mt-1 text-[11px] font-bold leading-relaxed text-slate-400">
            한국어를 고쳐도 영어·스페인어 등 다른 언어 번역은 그대로 남습니다. 번역은 `npm run
            translate:status` 로 따로 확인합니다.
          </p>
        </section>

        {/* 기본 정보 */}
        <section className="rounded-lg bg-white p-4 shadow-sm">
          <h2 className="mb-3 text-sm font-black text-slate-900">기본 정보</h2>
          <Field label="주소" value={form.location} onChange={(v) => set('location', v)} />
          <Field label="전화" value={form.phone} onChange={(v) => set('phone', v)} />
          <Field
            label="홈페이지"
            value={form.homepage_url}
            onChange={(v) => set('homepage_url', v)}
          />
          <Field label="팩스 (단체 순례 예약용)" value={form.fax} onChange={(v) => set('fax', v)} />
          <p className="mt-2 text-[11px] font-bold leading-relaxed text-slate-400">
            교구·좌표는 여기서 고칠 수 없습니다. 지도와 순례 여권이 그 값을 기준으로 묶여 있어,
            바꾸려면 확인할 것이 많습니다.
          </p>
        </section>

        {/* 미사 시간 — 미카엘이 이 값으로 바로 답한다 */}
        <section className="rounded-lg bg-white p-4 shadow-sm" id="admin-mass-times">
          <h2 className="mb-1 text-sm font-black text-slate-900">미사 시간</h2>
          {form.mass_times.trim() !== '' && !form.mass_times_confirmed && (
            <p className="mb-3 rounded-lg bg-amber-50 px-3 py-2 text-xs font-bold text-amber-800">
              자동으로 모은 값입니다. 출처를 열어 맞는지 보고 「확인했어요」에 표시한 뒤 저장해야
              이용자에게 보입니다.
            </p>
          )}
          <TextArea
            label="미사 시간 (성지 공지 그대로, 예: 평일 07:00, 11:00 / 주일 10:00)"
            value={form.mass_times}
            onChange={(v) => set('mass_times', v)}
            rows={4}
          />
          <Field
            label="확인한 곳 (홈페이지 주소 또는 「전화 확인」)"
            value={form.mass_times_source}
            onChange={(v) => set('mass_times_source', v)}
          />
          {/^https?:\/\//.test(form.mass_times_source.trim()) && (
            <a
              href={form.mass_times_source.trim()}
              target="_blank"
              rel="noreferrer"
              className="mb-3 inline-block text-xs font-bold text-blue-700 underline"
            >
              출처 열어 보기
            </a>
          )}
          <Field
            label="확인한 날 (YYYY-MM-DD)"
            value={form.mass_times_checked_on}
            onChange={(v) => set('mass_times_checked_on', v)}
          />
          <label className="flex min-h-11 items-center gap-2 text-sm font-bold text-slate-900">
            <input
              type="checkbox"
              checked={form.mass_times_confirmed}
              onChange={(e) => confirmMass(e.target.checked)}
              className="h-5 w-5"
            />
            확인했어요 (이용자에게 보이기)
          </label>
        </section>

        {/* 주변 안내 */}
        <section className="rounded-lg bg-white p-4 shadow-sm">
          <h2 className="mb-3 text-sm font-black text-slate-900">주변 안내 (직접 쓰는 글)</h2>
          <TextArea
            label="주변 볼거리 (성지에서 걸어갈 만한 곳)"
            value={form.nearby_attractions}
            onChange={(v) => set('nearby_attractions', v)}
            rows={3}
          />
          <TextArea
            label="숙박 안내 (피정의 집·근처 숙소)"
            value={form.nearby_lodging}
            onChange={(v) => set('nearby_lodging', v)}
            rows={3}
          />
          <p className="mt-1 text-[11px] font-bold leading-relaxed text-slate-400">
            한국관광공사 실시간 맛집·숙박 목록과는 별개입니다. 그쪽은 저장하지 않고 매번 불러오므로
            여기서 고칠 수 없습니다.
          </p>
        </section>

        {/* 수정 이력 */}
        {revisions && revisions.length > 0 && (
          <section className="rounded-lg bg-white p-4 shadow-sm">
            <h2 className="mb-3 flex items-center gap-1.5 text-sm font-black text-slate-900">
              <History size={15} />
              수정 이력
            </h2>
            <ul className="flex flex-col gap-2">
              {revisions.map((rev) => (
                <li
                  key={rev.id}
                  className="flex items-center justify-between gap-3 rounded-lg bg-slate-50 px-3 py-3"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-700">
                      {new Date(rev.changedAt).toLocaleString('ko-KR')}
                    </p>
                    <p className="truncate text-[11px] font-bold text-slate-400">
                      {rev.fields.join(', ')}
                    </p>
                  </div>
                  <button
                    onClick={() =>
                      revert.mutate(rev.before, {
                        onSuccess: (result) =>
                          setMessage(
                            result.success
                              ? { kind: 'ok', text: '이 시점으로 되돌렸습니다.' }
                              : { kind: 'error', text: result.error ?? '되돌리지 못했습니다.' },
                          ),
                      })
                    }
                    disabled={revert.isPending}
                    className="flex shrink-0 items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-[11px] font-bold text-slate-600 disabled:opacity-50"
                  >
                    <RotateCcw size={12} />이 값으로
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>

      {/* 저장 — 현장에서 한 손으로 누르는 자리 */}
      <div className="fixed inset-x-0 bottom-0 mx-auto max-w-3xl border-t border-slate-200 bg-white px-5 py-3">
        {message && (
          <p
            role="status"
            className={`mb-2 text-center text-sm font-bold ${
              message.kind === 'ok' ? 'text-emerald-600' : 'text-red-600'
            }`}
          >
            {message.text}
          </p>
        )}
        <button
          onClick={handleSave}
          disabled={update.isPending}
          className="flex w-full items-center justify-center gap-2 rounded-lg bg-slate-900 py-4 text-base font-bold text-white disabled:opacity-50"
        >
          <Save size={18} />
          {update.isPending ? '저장 중…' : '글 저장'}
        </button>
      </div>
    </div>
  );
}

function todayKey(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function Field({
  label,
  value,
  onChange,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}) {
  return (
    <label className="mb-3 block">
      <span className="mb-1.5 block text-xs font-bold text-slate-500">{label}</span>
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-3 text-sm font-bold text-slate-900 focus:border-slate-900 focus:outline-none"
      />
    </label>
  );
}

function TextArea({
  label,
  value,
  onChange,
  rows,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  rows: number;
}) {
  return (
    <label className="mb-3 block">
      <span className="mb-1.5 block text-xs font-bold text-slate-500">{label}</span>
      <textarea
        value={value}
        onChange={(e) => onChange(e.target.value)}
        rows={rows}
        className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-3 text-sm font-medium leading-relaxed text-slate-900 focus:border-slate-900 focus:outline-none"
      />
    </label>
  );
}
