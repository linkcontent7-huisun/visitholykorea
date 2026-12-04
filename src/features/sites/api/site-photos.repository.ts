/** 성지 「사진 모음」(holy_site_photos) 조회 — 사장님 2026-12-04 */

import { supabase } from '@/shared/api/supabase';

export interface SiteGalleryPhoto {
  id: string;
  url: string;
  placeKey: string | null;
  placeLabel: string | null;
  imageSource: string | null;
  imageLicense: string | null;
  sortOrder: number;
}

interface Row {
  id: string;
  image_url: string;
  place_key: string | null;
  place_label: string | null;
  image_source: string | null;
  image_license: string | null;
  sort_order: number;
}

export const toGalleryPhoto = (r: Row): SiteGalleryPhoto => ({
  id: r.id,
  url: r.image_url,
  placeKey: r.place_key,
  placeLabel: r.place_label,
  imageSource: r.image_source,
  imageLicense: r.image_license,
  sortOrder: r.sort_order,
});

/**
 * 이 성지의 모음 사진(대표 사진 제외), 순서대로.
 * 표가 아직 없는 환경(마이그레이션 전)이면 빈 목록 — 상세 화면은 예전처럼 대표 사진 한 장을 보인다.
 */
export async function fetchSitePhotos(siteId: string): Promise<SiteGalleryPhoto[]> {
  const { data, error } = await supabase
    .from('holy_site_photos')
    .select('id, image_url, place_key, place_label, image_source, image_license, sort_order')
    .eq('site_id', siteId)
    .order('sort_order', { ascending: true })
    .order('created_at', { ascending: true });
  if (error) {
    console.warn('fetchSitePhotos skipped:', error.message);
    return [];
  }
  return ((data ?? []) as Row[]).map(toGalleryPhoto);
}
