import { supabase } from '@/shared/api/supabase';

/**
 * 성탄 기도 선물 짧은 링크 (`/g/코드`). 이름·기도는 서버에 1년 보관한다(2026-12-28 부터 보낸 카드. 그 전 것은 30일).
 * 표(`christmas_gifts`)가 아직 없거나 서버가 안 되면 null — 호출한 쪽이 주소에 담는 방식(/c/코드)으로 대신한다.
 */
export async function createGift(name: string, prayer: string): Promise<string | null> {
  try {
    const { data, error } = await supabase.rpc('create_christmas_gift', {
      p_name: name,
      p_prayer: prayer,
    });
    if (error || typeof data !== 'string' || !/^[0-9a-f]{8}$/.test(data)) return null;
    return data;
  } catch {
    return null;
  }
}

export async function fetchGift(code: string): Promise<{ name: string; prayer: string } | null> {
  if (!/^[0-9a-f]{8}$/i.test(code)) return null;
  try {
    const { data, error } = await supabase.rpc('get_christmas_gift', { p_code: code });
    if (error || !Array.isArray(data) || !data[0]) return null;
    const row = data[0] as { name?: string; prayer?: string };
    return { name: String(row.name ?? ''), prayer: String(row.prayer ?? '') };
  } catch {
    return null;
  }
}
