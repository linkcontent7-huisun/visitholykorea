import { supabase } from '@/shared/api/supabase';

/**
 * 하루 단위 숫자(방문·성탄 카드). 개인정보는 저장하지 않고 날짜별 합만 쌓는다.
 * 표·함수가 아직 없거나 서버가 안 되면 조용히 실패한다 — 화면은 숫자만 안 보일 뿐 정상이다.
 */
export interface CounterRow {
  /** null 이면 «전체 합» 줄 */
  day: string | null;
  key: 'visit' | 'christmas_card';
  n: number;
}

export async function bumpVisit(): Promise<void> {
  try {
    await supabase.rpc('bump_counter', { p_key: 'visit' });
  } catch {
    /* 숫자를 못 세도 앱은 그대로 */
  }
}

/** 홈 버튼에 보일 카드 총수. 관리자이거나 공개 스위치가 켜졌을 때만 숫자, 아니면 null. */
export async function fetchCardTotal(): Promise<number | null> {
  try {
    const { data, error } = await supabase.rpc('get_card_total');
    if (error || data == null) return null;
    const n = Number(data);
    return Number.isFinite(n) ? n : null;
  } catch {
    return null;
  }
}

/** 관리자 화면용: 최근 60일 날짜별 + 전체 합. 관리자가 아니면 빈 목록. */
export async function fetchAdminCounts(): Promise<CounterRow[]> {
  const { data, error } = await supabase.rpc('get_admin_counts');
  if (error || !Array.isArray(data)) return [];
  return (data as Array<{ day: string | null; key: string; n: number | string }>)
    .filter((r) => r.key === 'visit' || r.key === 'christmas_card')
    .map((r) => ({ day: r.day, key: r.key as CounterRow['key'], n: Number(r.n) }));
}
