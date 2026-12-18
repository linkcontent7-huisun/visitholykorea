import { haversineKm } from '@/shared/lib/geo';

/**
 * 주소록(본당·공소) 항목이 이미 상세 화면이 있는 성지와 같은 곳인지 찾는다.
 *
 * 왜: 같은 성당이 성지 표(설명·사진·둘러볼 곳이 있음)와 주소록(주소·전화만 있음)에 따로 들어 있다.
 * 검색에서 주소록 쪽을 누르면 설명글이 없어 «나오지 않는다»로 보였다(사장님 신고, 2026-12-18 대흥동성당).
 * 위치가 250 m 안이고 이름의 알맹이가 서로 겹칠 때만 같은 곳으로 본다 — 틀리게 잇는 것보다 안 잇는 쪽이 낫다.
 */
const SAME_PLACE_KM = 0.25;

const NOISE = /(천주교|성당|본당|성지|교회|주교좌|공소|순교|기념|\(.*?\)|\s|·|의)/g;

export function nameCore(name: string): string {
  return name.replace(NOISE, '');
}

interface SiteLike {
  id: string;
  name: string;
  coordinates?: { lat: number | null; lng: number | null } | null;
}
interface EntryLike {
  name: string;
  lat: number | null;
  lng: number | null;
}

export function findMatchingSite<S extends SiteLike>(
  entry: EntryLike,
  sites: readonly S[],
): S | null {
  if (entry.lat == null || entry.lng == null) return null;
  const a = nameCore(entry.name);
  if (!a) return null;
  let best: { site: S; km: number } | null = null;
  for (const site of sites) {
    const c = site.coordinates;
    if (!c || c.lat == null || c.lng == null) continue;
    const km = haversineKm(entry.lat, entry.lng, c.lat, c.lng);
    if (km > SAME_PLACE_KM) continue;
    const b = nameCore(site.name);
    if (!b || !(a.includes(b) || b.includes(a))) continue;
    if (!best || km < best.km) best = { site, km };
  }
  return best?.site ?? null;
}
