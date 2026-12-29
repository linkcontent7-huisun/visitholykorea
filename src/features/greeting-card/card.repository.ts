import { supabase } from '@/shared/api/supabase';

/**
 * 계절 카드(성탄·새해) 짧은 링크 만들기. 이름·기도는 서버에 1년 보관한다(성탄 카드와 같은 표. 2026-12-28 사장님 «새 카드만 1년», 그 전에 보낸 것은 30일).
 * 새 함수 `create_card_gift`(종류별로 숫자를 따로 셈, 20261227130000 SQL)가 아직 없으면
 * 예전 `create_christmas_gift` 로 만든다 — 그때는 새해 카드도 «성탄 카드» 숫자로 세어진다.
 * 둘 다 안 되면 null → 호출한 쪽이 주소에 담는 긴 링크로 대신한다.
 */
export type GiftKind = 'christmas' | 'newyear';
const CODE = /^[0-9a-f]{8}$/;

export async function createCardGift(
  kind: GiftKind,
  name: string,
  prayer: string,
): Promise<string | null> {
  try {
    const { data, error } = await supabase.rpc('create_card_gift', {
      p_kind: kind,
      p_name: name,
      p_prayer: prayer,
    });
    if (!error && typeof data === 'string' && CODE.test(data)) return data;
    // 'busy'·'bad_prayer' 는 예전 함수도 똑같이 막으므로 다시 부르지 않는다
    if (error && /busy|bad_prayer/.test(error.message ?? '')) return null;
  } catch {
    /* 아래 예전 함수로 */
  }
  try {
    const { data, error } = await supabase.rpc('create_christmas_gift', {
      p_name: name,
      p_prayer: prayer,
    });
    if (error || typeof data !== 'string' || !CODE.test(data)) return null;
    return data;
  } catch {
    return null;
  }
}
