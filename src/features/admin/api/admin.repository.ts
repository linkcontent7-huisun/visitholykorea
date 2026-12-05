/**
 * 관리자 콘솔 접근 계층.
 *
 * DB 행(snake_case) → 도메인 타입(camelCase) 변환은 이 파일에서만 한다.
 * 권한 검사는 **여기서 하지 않는다** — 화면에서 막는 건 눈속임일 뿐이고,
 * 실제 차단은 DB 의 RLS 정책과 security definer 함수가 한다
 * (`supabase/migrations/20260906000000_create_admin_console.sql`).
 * 이 파일이 하는 일은 "권한이 없으면 서버가 거절한다"를 사람 말로 옮기는 것뿐이다.
 */

import { supabase } from '@/shared/api/supabase';
import type { AdminPendingPhotoRow, AdminRole, SiteRevisionRow } from '@/shared/types/database';

/** 대기열 한 줄 — 이 성지에 무엇이 비어 있는가. */
export interface AdminSiteSummary {
  id: string;
  name: string;
  diocese: string;
  hasPhoto: boolean;
  hasDescription: boolean;
  hasHistory: boolean;
  hasPhone: boolean;
  hasHomepage: boolean;
  /** 사람이 확인한 미사 시간이 있는가 — 이것만 이용자에게 보인다 */
  hasMassTimes: boolean;
  /** 자동 수집됐지만 아직 확인 안 한 미사 시간이 있는가 — 「확인 필요」 */
  massTimesToReview: boolean;
  /** 비어 있는 항목 수(사진·소개·역사). 많이 빈 곳을 위로 올리는 데 쓴다. */
  missingCount: number;
}

/** 편집 화면이 다루는 칸만 모은 형태. 교구·좌표는 일부러 뺐다(지도·여권이 그 값으로 묶인다). */
export interface AdminSiteDraft {
  id: string;
  name: string;
  diocese: string;
  location: string;
  description: string;
  history: string;
  imageUrl: string | null;
  imageSource: string;
  imageLicense: string;
  phone: string;
  homepageUrl: string;
  fax: string;
  seoTitle: string;
  seoDescription: string;
  nearbyAttractions: string;
  nearbyLodging: string;
  massTimes: string;
  massTimesSource: string;
  /** YYYY-MM-DD 또는 '' */
  massTimesCheckedOn: string;
  massTimesConfirmed: boolean;
}

/** 저장 가능한 칸. DB 칸 이름 그대로 두어 update 에 바로 넘긴다. */
export interface AdminSitePatch {
  /** 헤드라인. 도슨트는 id 로 이어지지만 스탬프 문양·WYD 표시는 이름을 보므로 신중히. */
  name: string;
  location: string;
  description: string;
  history: string;
  image_source: string;
  image_license: string;
  phone: string;
  homepage_url: string;
  fax: string;
  seo_title: string;
  seo_description: string;
  nearby_attractions: string;
  nearby_lodging: string;
  mass_times: string;
  mass_times_source: string;
  mass_times_checked_on: string;
  /** 사장님이 「확인했어요」에 표시했는가 — 다른 칸을 고치다 자동 수집값이 덩달아 공개되지 않게 따로 받는다 */
  mass_times_confirmed: boolean;
}

/** 편집 화면이 저장하는 DB 칸. fetch·update·revert 셋이 같은 목록을 써야 빠지는 칸이 없다. */
const EDITABLE_COLUMNS = [
  'name',
  'location',
  'description',
  'history',
  'image_source',
  'image_license',
  'phone',
  'homepage_url',
  'fax',
  'seo_title',
  'seo_description',
  'nearby_attractions',
  'nearby_lodging',
  'mass_times',
  'mass_times_source',
  'mass_times_checked_on',
] as const;

export interface AdminPendingPhoto {
  photoId: string;
  stampId: string;
  siteId: string;
  siteName: string;
  photoUrl: string;
  note: string | null;
  featured: boolean;
  createdAt: string;
}

export interface SiteRevision {
  id: string;
  changedAt: string;
  fields: string[];
  before: Record<string, unknown>;
}

export interface AdminResult {
  success: boolean;
  error?: string;
}

/** 빈 문자열은 DB 에 null 로 넣는다 — ''와 null 이 섞이면 "비었나" 판단이 흔들린다. */
function nullable(value: string): string | null {
  const trimmed = value.trim();
  return trimmed === '' ? null : trimmed;
}

function text(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

/** 서버가 거절한 이유를 사람 말로. 권한 오류는 이유를 정확히 알려야 다음 행동이 나온다. */
function toMessage(error: { message: string }, fallback: string): string {
  if (error.message.includes('권한')) return '이 성지를 고칠 권한이 없습니다.';
  console.error('admin.repository:', error.message);
  return fallback;
}

/** 내 권한 등급. 로그인하지 않았으면 member 가 나온다. */
export async function fetchMyRole(): Promise<AdminRole> {
  const { data, error } = await supabase.rpc('admin_role');
  if (error) {
    console.error('fetchMyRole error:', error.message);
    return 'member';
  }
  return (data as AdminRole | null) ?? 'member';
}

/**
 * 「오늘 채울 곳」 대기열.
 *
 * 208줄을 그냥 늘어놓으면 어디부터 손댈지 알 수 없다. 비어 있는 항목 수로
 * 정렬해서 **가장 많이 빈 곳이 맨 위**에 오게 한다.
 * 권한이 없는 사람도 성지 목록 자체는 읽을 수 있다(공개 데이터). 막는 건 저장 쪽이다.
 */
export async function fetchAdminQueue(): Promise<AdminSiteSummary[]> {
  const { data, error } = await supabase
    .from('holy_sites')
    .select(
      'id, name, diocese, image_url, description, history, phone, homepage_url, mass_times, mass_times_confirmed',
    )
    .order('name');

  if (error) {
    throw new Error(`fetchAdminQueue: ${error.message}`);
  }

  return (data ?? []).map(toSiteSummary).sort(byMostMissing);
}

/** 대기열 한 줄 만들기. 빈 문자열도 "없음"으로 친다 — 공백만 있는 소개글은 없는 것이다. */
export function toSiteSummary(row: Record<string, unknown>): AdminSiteSummary {
  const filled = (value: unknown) => typeof value === 'string' && value.trim() !== '';
  const hasPhoto = filled(row.image_url);
  const hasDescription = filled(row.description);
  const hasHistory = filled(row.history);
  const hasMass = filled(row.mass_times);

  return {
    id: row.id as string,
    name: row.name as string,
    diocese: (row.diocese as string | null) ?? '',
    hasPhoto,
    hasDescription,
    hasHistory,
    hasPhone: filled(row.phone),
    hasHomepage: filled(row.homepage_url),
    hasMassTimes: hasMass && row.mass_times_confirmed === true,
    massTimesToReview: hasMass && row.mass_times_confirmed !== true,
    missingCount: [hasPhoto, hasDescription, hasHistory].filter((v) => !v).length,
  };
}

/** 많이 빈 곳이 위로. 같으면 이름순 — 목록 순서가 매번 바뀌면 어디까지 했는지 잊는다. */
export function byMostMissing(a: AdminSiteSummary, b: AdminSiteSummary): number {
  return b.missingCount - a.missingCount || a.name.localeCompare(b.name, 'ko');
}

/** 편집할 성지 1곳. */
export async function fetchSiteDraft(id: string): Promise<AdminSiteDraft> {
  const { data, error } = await supabase
    .from('holy_sites')
    // supabase-js 는 select 문자열을 타입으로 해석하므로 글자 그대로 적어야 한다.
    // EDITABLE_COLUMNS 와 같은 목록이어야 한다 — 칸을 늘리면 여기도 같이.
    .select(
      'id, diocese, image_url, name, location, description, history, image_source, image_license, phone, homepage_url, fax, seo_title, seo_description, nearby_attractions, nearby_lodging, mass_times, mass_times_source, mass_times_checked_on, mass_times_confirmed',
    )
    .eq('id', id)
    .single();

  if (error || !data) {
    throw new Error(`fetchSiteDraft: ${error?.message ?? '성지를 찾지 못했습니다'}`);
  }

  return {
    id: data.id as string,
    name: data.name as string,
    diocese: text(data.diocese),
    location: text(data.location),
    description: text(data.description),
    history: text(data.history),
    imageUrl: (data.image_url as string | null) ?? null,
    imageSource: text(data.image_source),
    imageLicense: text(data.image_license),
    phone: text(data.phone),
    homepageUrl: text(data.homepage_url),
    fax: text(data.fax),
    seoTitle: text(data.seo_title),
    seoDescription: text(data.seo_description),
    nearbyAttractions: text(data.nearby_attractions),
    nearbyLodging: text(data.nearby_lodging),
    massTimes: text(data.mass_times),
    massTimesSource: text(data.mass_times_source),
    massTimesCheckedOn: text(data.mass_times_checked_on),
    massTimesConfirmed: data.mass_times_confirmed === true,
  };
}

/** 글 저장. 이전 값은 DB 트리거가 자동으로 site_revisions 에 남긴다. */
export async function updateSite(id: string, patch: AdminSitePatch): Promise<AdminResult> {
  // 이름은 비울 수 없다 — 빈 헤드라인이 목록·지도·여권에 그대로 뜬다.
  if (patch.name.trim().length === 0) {
    return { success: false, error: '성지 이름은 비울 수 없습니다.' };
  }

  const row: Record<string, string | boolean | null> = {};
  for (const column of EDITABLE_COLUMNS) {
    row[column] = column === 'name' ? patch.name.trim() : nullable(patch[column]);
  }
  // 미사 시간이 비면 「확인함」도 의미가 없다
  row.mass_times_confirmed = patch.mass_times_confirmed && row.mass_times !== null;

  const { error } = await supabase.from('holy_sites').update(row).eq('id', id);

  if (error) {
    return { success: false, error: toMessage(error, '저장하지 못했습니다.') };
  }
  return { success: true };
}

/**
 * 대표 사진 교체.
 *
 * 성지당 파일 하나(`<성지id>.jpg`)로 덮어쓴다 — 옛 사진이 저장소에 쌓이지 않는다.
 * 덮어쓰면 URL 이 그대로라 브라우저가 옛 사진을 계속 보여주므로,
 * 순례자 사진과 같은 방식으로 뒤에 버전 값을 붙여 캐시를 깨뜨린다.
 */
export async function uploadSitePhoto(
  siteId: string,
  photo: Blob,
  attribution: { source: string; license: string },
): Promise<AdminResult> {
  const path = `${siteId}.jpg`;

  const { error: uploadError } = await supabase.storage
    .from('site-photos')
    .upload(path, photo, { upsert: true, contentType: 'image/jpeg' });

  if (uploadError) {
    return { success: false, error: toMessage(uploadError, '사진을 올리지 못했습니다.') };
  }

  const { data: pub } = supabase.storage.from('site-photos').getPublicUrl(path);
  const url = `${pub.publicUrl}?v=${Date.now()}`;

  const { error } = await supabase
    .from('holy_sites')
    .update({
      image_url: url,
      image_source: nullable(attribution.source),
      image_license: nullable(attribution.license),
    })
    .eq('id', siteId);

  if (error) {
    return { success: false, error: toMessage(error, '사진은 올라갔지만 연결에 실패했습니다.') };
  }
  return { success: true };
}

// ── 사진 모음(holy_site_photos) — 사장님 2026-12-04 ──

export interface GalleryPhotoInput {
  placeKey: string | null;
  placeLabel: string;
  source: string;
  license: string;
}

/** 모음에 사진 한 장을 더한다 — 파일은 site-photos/gallery/<site_id>/<시각>.jpg, 맨 뒤 순서로 */
export async function addGalleryPhoto(
  siteId: string,
  photo: Blob,
  input: GalleryPhotoInput,
  sortOrder: number,
): Promise<AdminResult> {
  const path = `gallery/${siteId}/${Date.now()}.jpg`;
  const { error: uploadError } = await supabase.storage
    .from('site-photos')
    .upload(path, photo, { upsert: false, contentType: 'image/jpeg' });
  if (uploadError)
    return { success: false, error: toMessage(uploadError, '사진을 올리지 못했습니다.') };

  const { data: pub } = supabase.storage.from('site-photos').getPublicUrl(path);
  const { error } = await supabase.from('holy_site_photos').insert({
    site_id: siteId,
    image_url: pub.publicUrl,
    place_key: input.placeKey,
    place_label: nullable(input.placeLabel),
    image_source: nullable(input.source),
    image_license: nullable(input.license),
    sort_order: sortOrder,
  });
  if (error)
    return { success: false, error: toMessage(error, '사진은 올라갔지만 모음에 넣지 못했습니다.') };
  return { success: true };
}

/** 모음 사진의 장소 이름·출처 고치기 */
export async function updateGalleryPhoto(
  photoId: string,
  input: GalleryPhotoInput,
): Promise<AdminResult> {
  const { error } = await supabase
    .from('holy_site_photos')
    .update({
      place_key: input.placeKey,
      place_label: nullable(input.placeLabel),
      image_source: nullable(input.source),
      image_license: nullable(input.license),
    })
    .eq('id', photoId);
  if (error) return { success: false, error: toMessage(error, '고치지 못했습니다.') };
  return { success: true };
}

/** 순서 다시 매기기 — ids 순서대로 0,1,2… */
export async function reorderGalleryPhotos(ids: string[]): Promise<AdminResult> {
  for (const [i, id] of ids.entries()) {
    const { error } = await supabase
      .from('holy_site_photos')
      .update({ sort_order: i })
      .eq('id', id);
    if (error) return { success: false, error: toMessage(error, '순서를 바꾸지 못했습니다.') };
  }
  return { success: true };
}

/** 모음에서 빼기 — 행만 지운다(파일은 버킷에 남아 되살릴 수 있다) */
export async function removeGalleryPhoto(photoId: string): Promise<AdminResult> {
  const { error } = await supabase.from('holy_site_photos').delete().eq('id', photoId);
  if (error) return { success: false, error: toMessage(error, '빼지 못했습니다.') };
  return { success: true };
}

/** 승인함 — 순례자가 올린 사진들. 최근 것이 위로. */
export async function fetchPendingPhotos(): Promise<AdminPendingPhoto[]> {
  const { data, error } = await supabase
    .from('admin_pending_photos')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(100);

  if (error) {
    throw new Error(`fetchPendingPhotos: ${error.message}`);
  }

  return ((data ?? []) as AdminPendingPhotoRow[]).map((row) => ({
    photoId: row.photo_id,
    stampId: row.stamp_id,
    siteId: row.site_id,
    siteName: row.site_name,
    photoUrl: row.photo_url,
    note: row.note,
    featured: row.photo_featured,
    createdAt: row.created_at,
  }));
}

/** 순례자 사진을 그 성지의 대표 사진으로 승인(또는 승인 취소)한다. */
export async function setPhotoFeatured(photoId: string, featured: boolean): Promise<AdminResult> {
  const { error } = await supabase.rpc('admin_set_photo_featured', {
    p_photo_id: photoId,
    p_featured: featured,
  });
  if (error) {
    return { success: false, error: toMessage(error, '승인 상태를 바꾸지 못했습니다.') };
  }
  return { success: true };
}

/** 부적절한 사진·글을 즉시 내린다. */
export async function setNoteHidden(stampId: string, hidden: boolean): Promise<AdminResult> {
  const { error } = await supabase.rpc('admin_set_note_hidden', {
    p_stamp_id: stampId,
    p_hidden: hidden,
  });
  if (error) {
    return { success: false, error: toMessage(error, '숨김 처리에 실패했습니다.') };
  }
  return { success: true };
}

/** 이 성지를 언제 무엇을 고쳤는지. 되돌리기의 재료. */
export async function fetchRevisions(siteId: string): Promise<SiteRevision[]> {
  const { data, error } = await supabase
    .from('site_revisions')
    .select('id, changed_at, fields, before')
    .eq('site_id', siteId)
    .order('changed_at', { ascending: false })
    .limit(20);

  if (error) {
    throw new Error(`fetchRevisions: ${error.message}`);
  }

  return ((data ?? []) as SiteRevisionRow[]).map((row) => ({
    id: row.id,
    changedAt: row.changed_at,
    fields: row.fields,
    before: row.before,
  }));
}

/**
 * 이력 한 줄로 되돌린다.
 *
 * 되돌리기도 하나의 수정이라 새 이력이 또 쌓인다(되돌리기를 되돌릴 수 있다).
 * 편집 화면이 다루는 칸만 복원한다 — 좌표·교구처럼 화면에서 못 고치는 값은
 * 화면에서 바뀌었을 리가 없으니 건드리지 않는다.
 */
export async function revertSite(
  siteId: string,
  before: Record<string, unknown>,
): Promise<AdminResult> {
  const row: Record<string, string | boolean | null> = {
    image_url: (before.image_url as string | null) ?? null,
    mass_times_confirmed: before.mass_times_confirmed === true,
  };
  for (const column of EDITABLE_COLUMNS) {
    row[column] = (before[column] as string | null) ?? null;
  }

  const { error } = await supabase.from('holy_sites').update(row).eq('id', siteId);

  if (error) {
    return { success: false, error: toMessage(error, '되돌리지 못했습니다.') };
  }
  return { success: true };
}
