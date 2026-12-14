import { ArrowDown, ArrowUp, ImagePlus, Trash2 } from 'lucide-react';
import { useEffect, useState, type ChangeEvent } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '@/shared/api/query-keys';
import { shrinkPhoto } from '@/shared/lib/photo';
import { useSitePhotos } from '@/features/sites/hooks/use-site-photos';
import { PHOTO_PLACES, isPhotoPlaceKey } from '@/features/sites/lib/photo-places';
import type { SiteGalleryPhoto } from '@/features/sites/api/site-photos.repository';
import {
  addGalleryPhoto,
  removeGalleryPhoto,
  reorderGalleryPhotos,
  updateGalleryPhoto,
  type AdminResult,
  type GalleryPhotoInput,
} from '../api/admin.repository';

const OWN = '직접 쓰기';
const placeOptions = Object.entries(PHOTO_PLACES).map(([key, l]) => ({ key, ko: l.ko }));

/**
 * 성지 「사진 모음」 편집 (사장님 2026-12-04) — 대표 사진 밖의 사진을 여러 장 올리고
 * 사진마다 장소(목록에서 고르기 · 없으면 직접 쓰기)와 출처를 적는다. 상세 화면 맨 위에 모아 보인다.
 */
export function SiteGalleryEditor({ siteId }: { siteId: string }) {
  const { data: photos = [], isLoading } = useSitePhotos(siteId);
  const queryClient = useQueryClient();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);
  const [picked, setPicked] = useState<{ blob: Blob; preview: string } | null>(null);
  const [form, setForm] = useState<GalleryPhotoInput>({
    placeKey: 'entrance',
    placeLabel: '',
    source: '',
    license: '',
  });

  useEffect(
    () => () => {
      if (picked) URL.revokeObjectURL(picked.preview);
    },
    [picked],
  );

  const run = async (job: () => Promise<AdminResult>, ok: string) => {
    setBusy(true);
    const r = await job();
    setBusy(false);
    setMsg(
      r.success ? { kind: 'ok', text: ok } : { kind: 'error', text: r.error ?? '실패했습니다.' },
    );
    if (r.success)
      await queryClient.invalidateQueries({ queryKey: queryKeys.sites.photos(siteId) });
    return r.success;
  };

  const pick = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const blob = await shrinkPhoto(file);
    if (picked) URL.revokeObjectURL(picked.preview);
    setPicked({ blob, preview: URL.createObjectURL(blob) });
    setMsg(null);
  };

  const add = async () => {
    if (!picked) return;
    const next = photos.length ? Math.max(...photos.map((p) => p.sortOrder)) + 1 : 0;
    if (
      await run(() => addGalleryPhoto(siteId, picked.blob, form, next), '사진 모음에 넣었습니다.')
    ) {
      URL.revokeObjectURL(picked.preview);
      setPicked(null);
    }
  };

  const move = (i: number, d: -1 | 1) => {
    const ids = photos.map((p) => p.id);
    const j = i + d;
    if (j < 0 || j >= ids.length) return;
    [ids[i], ids[j]] = [ids[j]!, ids[i]!];
    void run(() => reorderGalleryPhotos(ids), '순서를 바꿨습니다.');
  };

  return (
    <section className="rounded-lg bg-white p-4 shadow-sm">
      <h2 className="mb-1 text-sm font-black text-slate-900">
        사진 모음 (상세 화면 맨 위에 모아 보임)
      </h2>
      <p className="mb-3 text-[11px] font-bold leading-relaxed text-slate-400">
        대표 사진이 첫 장, 여기 사진이 그 뒤에 붙습니다. 사진마다 장소를 고르면 6개 언어로 나오고,
        목록에 없으면 직접 씁니다(한국어로만 보임).
      </p>

      {isLoading ? (
        <p className="text-xs font-bold text-slate-400">불러오는 중…</p>
      ) : photos.length === 0 ? (
        <p className="text-xs font-bold text-slate-400">아직 모음 사진이 없습니다.</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {photos.map((p, i) => (
            <GalleryRow
              key={p.id}
              photo={p}
              first={i === 0}
              last={i === photos.length - 1}
              busy={busy}
              onUp={() => move(i, -1)}
              onDown={() => move(i, 1)}
              onSave={(input) => void run(() => updateGalleryPhoto(p.id, input), '고쳤습니다.')}
              onRemove={() => void run(() => removeGalleryPhoto(p.id), '모음에서 뺐습니다.')}
            />
          ))}
        </ul>
      )}

      <div className="mt-4 rounded-lg border border-dashed border-slate-300 p-3">
        {picked && (
          <img
            src={picked.preview}
            alt="새 사진 미리보기"
            className="mb-2 aspect-[4/3] w-full rounded object-cover"
          />
        )}
        <label className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-slate-200 py-3 text-sm font-bold text-slate-700">
          <ImagePlus size={18} />
          {picked ? '다시 고르기' : '모음에 넣을 사진 고르기'}
          <input type="file" accept="image/*" onChange={(e) => void pick(e)} className="hidden" />
        </label>
        {picked && (
          <>
            <PlaceAndCredit value={form} onChange={setForm} />
            <button
              onClick={() => void add()}
              disabled={busy}
              className="mt-2 w-full rounded-lg bg-slate-900 py-3 text-sm font-bold text-white disabled:opacity-50"
            >
              {busy ? '올리는 중…' : '사진 모음에 넣기'}
            </button>
          </>
        )}
      </div>

      {msg && (
        <p
          className={`mt-2 text-xs font-bold ${msg.kind === 'ok' ? 'text-emerald-600' : 'text-red-500'}`}
        >
          {msg.text}
        </p>
      )}
    </section>
  );
}

function GalleryRow({
  photo,
  first,
  last,
  busy,
  onUp,
  onDown,
  onSave,
  onRemove,
}: {
  photo: SiteGalleryPhoto;
  first: boolean;
  last: boolean;
  busy: boolean;
  onUp: () => void;
  onDown: () => void;
  onSave: (v: GalleryPhotoInput) => void;
  onRemove: () => void;
}) {
  const [v, setV] = useState<GalleryPhotoInput>({
    placeKey: isPhotoPlaceKey(photo.placeKey) ? photo.placeKey : null,
    placeLabel: photo.placeLabel ?? '',
    source: photo.imageSource ?? '',
    license: photo.imageLicense ?? '',
  });
  return (
    <li className="flex gap-3 rounded-lg border border-slate-200 p-2">
      <img
        src={photo.url}
        alt={photo.placeLabel || '등록된 성지 사진'}
        className="h-20 w-24 shrink-0 rounded object-cover"
      />
      <div className="min-w-0 flex-1">
        <PlaceAndCredit value={v} onChange={setV} compact />
        <div className="mt-1.5 flex flex-wrap gap-1.5">
          <button
            disabled={busy}
            onClick={() => onSave(v)}
            className="rounded bg-slate-900 px-2.5 py-1.5 text-xs font-bold text-white disabled:opacity-50"
          >
            저장
          </button>
          <button
            disabled={busy || first}
            onClick={onUp}
            aria-label="앞으로"
            className="rounded border border-slate-200 px-2 py-1.5 disabled:opacity-30"
          >
            <ArrowUp size={14} />
          </button>
          <button
            disabled={busy || last}
            onClick={onDown}
            aria-label="뒤로"
            className="rounded border border-slate-200 px-2 py-1.5 disabled:opacity-30"
          >
            <ArrowDown size={14} />
          </button>
          <button
            disabled={busy}
            onClick={onRemove}
            className="ml-auto flex items-center gap-1 rounded border border-red-200 px-2 py-1.5 text-xs font-bold text-red-500 disabled:opacity-50"
          >
            <Trash2 size={13} />
            빼기
          </button>
        </div>
      </div>
    </li>
  );
}

function PlaceAndCredit({
  value,
  onChange,
  compact = false,
}: {
  value: GalleryPhotoInput;
  onChange: (v: GalleryPhotoInput) => void;
  compact?: boolean;
}) {
  const input =
    'w-full rounded border border-slate-200 px-2 py-1.5 text-xs font-bold text-slate-800';
  return (
    <div className={`grid gap-1.5 ${compact ? '' : 'mt-2'}`}>
      <select
        aria-label="장소"
        className={input}
        value={value.placeKey ?? OWN}
        onChange={(e) =>
          onChange({ ...value, placeKey: e.target.value === OWN ? null : e.target.value })
        }
      >
        {placeOptions.map((o) => (
          <option key={o.key} value={o.key}>
            {o.ko}
          </option>
        ))}
        <option value={OWN}>{OWN}</option>
      </select>
      {value.placeKey === null && (
        <input
          className={input}
          placeholder="장소 이름 (예: 김대건 신부 동상)"
          aria-label="장소 이름"
          value={value.placeLabel}
          onChange={(e) => onChange({ ...value, placeLabel: e.target.value })}
        />
      )}
      <input
        className={input}
        placeholder="사진 출처 (예: 문창동성당 신정규 베드로 형제님 제공)"
        aria-label="사진 출처"
        value={value.source}
        onChange={(e) => onChange({ ...value, source: e.target.value })}
      />
      <input
        className={input}
        placeholder="이용 조건 (비우면 표시 안 함)"
        aria-label="이용 조건"
        value={value.license}
        onChange={(e) => onChange({ ...value, license: e.target.value })}
      />
    </div>
  );
}
