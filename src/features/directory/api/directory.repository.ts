/**
 * 교구 주소록(catholic_directory) 데이터 계층.
 *
 * 5,918건은 우리가 직접 수집한 자체 데이터라 자유롭게 조회·캐싱할 수 있다
 * (TourAPI 와 다른 점). 반경 검색은 사각 범위 질의 + 클라이언트 거리 계산
 * 2단계로 한다 — 근거는 lib/nearby-directory.ts 상단 주석.
 */

import { ilikeContains } from '@/shared/api/postgrest-filter';
import { supabase } from '@/shared/api/supabase';
import type { Coordinates } from '@/shared/types/domain';
import type { CatholicDirectoryRow } from '@/shared/types/database';
import {
  bboxAround,
  rankNearby,
  toDirectoryDetails,
  type DirectoryDetails,
  type NearbyPlace,
} from '../lib/nearby-directory';
import { directoryCoreTerm, rankDirectoryResults } from '../lib/directory-search';
import { pickDirectoryTranslation, type DirectoryTranslation } from '../lib/directory-translation';

/** 순례자에게 보여줄 가치가 있는 구분만. 출판사·단체까지 내밀면 소음이 된다. */
const VISITOR_CATEGORIES = ['본당', '공소', '피정의집'];

export interface DirectoryEntry {
  id: string;
  name: string;
  category: string;
  diocese: string | null;
  phone: string | null;
  address: string | null;
  lat: number | null;
  lng: number | null;
  nameRomanized: string | null;
  addressRomanized: string | null;
  details?: DirectoryDetails | null;
}

// 한 문자열이어야 한다 — `+` 로 이으면 supabase-js 가 열 이름을 못 읽어 타입이 깨진다(11/2)
const DIRECTORY_COLUMNS =
  'id, name, category, diocese, phone, address, lat, lng, name_romanized, address_romanized, description, mass_times, patron, founded_on, homepage';

function toDirectoryEntry(row: CatholicDirectoryRow): DirectoryEntry {
  return {
    id: row.id,
    name: row.name,
    category: row.category,
    diocese: row.diocese,
    phone: row.phone,
    address: row.address,
    lat: row.lat,
    lng: row.lng,
    nameRomanized: row.name_romanized,
    addressRomanized: row.address_romanized,
    details: toDirectoryDetails(row),
  };
}

/**
 * 본당·공소·피정의집 이름·주소·교구 부분 일치 검색.
 *
 * 208곳 성지(holy_sites)와 별개다 — 순례자가 검색창에 "명동"을 치면 성지
 * 명동대성당뿐 아니라 다른 지역 "명동성당" 본당도 찾을 수 있어야 한다는
 * 피드백(2026-09-07)에 대한 답. `VISITOR_CATEGORIES` 로 사회복지기관·수도회 같은
 * 순례자와 무관한 항목은 걸러낸다.
 *
 * `name_romanized`/`address_romanized`(기계적 로마자 표기, 2026-09-07)도 함께
 * 훑는다 — 한글을 못 치는 외국인이 "Myeongdong" 처럼 로마자로 검색해도 찾아야 한다.
 */
export async function searchDirectory(term: string, limit = 10): Promise<DirectoryEntry[]> {
  const trimmed = term.trim();
  if (!trimmed) return [];
  // 「서귀포성당」 → 「서귀포」 (이름은 「성당」 없이 저장돼 있다 — lib/directory-search.ts)
  const core = directoryCoreTerm(trimmed);

  // 넉넉히 받아 화면에서 이름이 같은 곳을 앞으로 올린다. DB 순서대로 자르면
  // 「서귀포」 본당이 서귀포시 주소의 다른 공소들에 밀려 안 보였다(11/2 실측).
  const { data, error } = await supabase
    .from('directory_public')
    .select(DIRECTORY_COLUMNS)
    .in('category', VISITOR_CATEGORIES)
    .or(
      [
        ilikeContains('name', core),
        ilikeContains('name_compact', core),
        ilikeContains('address', core),
        ilikeContains('diocese', core),
        ilikeContains('name_romanized', trimmed),
        ilikeContains('address_romanized', trimmed),
      ].join(','),
    )
    .limit(60);

  if (error) {
    console.warn('searchDirectory 건너뜀:', error.message);
    return [];
  }
  return rankDirectoryResults(
    ((data ?? []) as CatholicDirectoryRow[]).map(toDirectoryEntry),
    trimmed,
    limit,
  );
}

export async function fetchNearbyDirectory(
  coords: Coordinates,
  radiusKm = 5,
  limit = 5,
): Promise<NearbyPlace[]> {
  const { lat, lng } = coords;
  if (lat == null || lng == null) return [];

  const box = bboxAround(lat, lng, radiusKm);
  const { data, error } = await supabase
    .from('directory_public')
    .select(DIRECTORY_COLUMNS)
    .in('category', VISITOR_CATEGORIES)
    .gte('lat', box.latMin)
    .lte('lat', box.latMax)
    .gte('lng', box.lngMin)
    .lte('lng', box.lngMax);

  if (error) {
    console.error('fetchNearbyDirectory error:', error);
    return [];
  }
  return rankNearby(lat, lng, (data ?? []) as CatholicDirectoryRow[], radiusKm, limit);
}

/**
 * 본당 한 곳의 설명·미사 시간·주보성인 번역(요청 언어 → 영어 한 번에).
 * 표가 아직 운영에 없거나(팀장 승낙 뒤 생성) 번역이 없으면 null — 화면은 한국어 원문을 쓴다.
 */
export async function fetchDirectoryTranslation(
  directoryId: string,
  languages: string[],
): Promise<DirectoryTranslation | null> {
  if (languages.length === 0) return null;
  const { data, error } = await supabase
    .from('catholic_directory_translations')
    .select('language, description, mass_times, patron')
    .eq('directory_id', directoryId)
    .in('language', languages);
  if (error) {
    console.warn('fetchDirectoryTranslation 건너뜀:', error.message);
    return null;
  }
  return pickDirectoryTranslation(data ?? [], languages);
}
