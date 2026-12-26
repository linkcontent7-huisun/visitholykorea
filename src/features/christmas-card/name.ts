/**
 * 성탄 카드의 이름 처리. 이름은 주소의 `n` 값에서만 읽고, 서버에는 저장하지 않는다.
 * 9자 제한 · 꺾쇠·따옴표 제거 · 욕설/광고 낌새가 있으면 기본값(2026-12-22).
 */
export const DEFAULT_NAME = '순례자';
const MAX = 9;
// 완전한 목록이 아니라 가장 흔한 것만 거르는 최소 장치다. 걸리면 이름 대신 기본값을 쓴다.
const BLOCK = [
  '시발',
  '씨발',
  '병신',
  '좆',
  '개새',
  '지랄',
  '섹스',
  '야동',
  '카지노',
  '바카라',
  '토토',
  '대출',
  'http',
  'www',
  '.com',
  '카톡',
  '텔레',
];

export function cleanName(raw: string | null | undefined): string {
  if (!raw) return DEFAULT_NAME;
  const t = raw
    .replace(/[<>"'`&\\]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, MAX);
  if (!t) return DEFAULT_NAME;
  const flat = t.toLowerCase().replace(/[\s._-]/g, '');
  return BLOCK.some((w) => flat.includes(w)) ? DEFAULT_NAME : t;
}

/** 기도 글: 80자까지. 주소에만 담기므로(서버 저장 없음) 짧게 둔다. 욕설·광고 낌새가 있으면 비운다. */
export const PRAYER_MAX = 80;
/** 새해 인사카드는 150자까지(2026-12-27 사장님 «150자»). 성탄 카드는 80자 그대로. */
export const NEW_YEAR_PRAYER_MAX = 150;
export function cleanPrayer(raw: string | null | undefined, max = PRAYER_MAX): string {
  if (!raw) return '';
  const noCtl = Array.from(raw)
    .filter((c) => c.charCodeAt(0) >= 32)
    .join('');
  const t = noCtl
    .replace(/[<>`\\]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, max);
  const flat = t.toLowerCase().replace(/[\s._-]/g, '');
  return BLOCK.some((w) => flat.includes(w)) ? '' : t;
}

export function cardUrl(
  name: string,
  from: string,
  prayer = '',
  path = '/christmas',
  max = PRAYER_MAX,
): string {
  const u = new URL(path, window.location.origin);
  if (name && name !== DEFAULT_NAME) u.searchParams.set('n', name);
  const p = cleanPrayer(prayer, max);
  if (p) u.searchParams.set('p', p);
  u.searchParams.set('from', from);
  return u.toString();
}

/**
 * 짧은 링크 `/c/<코드>` — 이름·기도를 «이름 줄바꿈 기도» 로 이어 UTF-8 → base64url 로 담는다(서버 저장 없음).
 * 한글이 %EB%A7%88 처럼 글자당 9칸이던 것이 글자당 4칸이라 주소가 절반 이하로 짧아진다. (2026-12-23 사장님)
 * 풀어 읽는 쪽은 `api/_lib/christmas-name.ts` 의 unpackCard 와 짝이다.
 */
export function packCard(name: string, prayer: string): string {
  const n = name && name !== DEFAULT_NAME ? cleanName(name) : '';
  const bytes = new TextEncoder().encode(`${n}\n${cleanPrayer(prayer)}`);
  let bin = '';
  bytes.forEach((b) => {
    bin += String.fromCharCode(b);
  });
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function shortCardUrl(name: string, prayer: string): string {
  return `${window.location.origin}/c/${packCard(name, prayer)}`;
}

/** `/c/<코드>` 를 푼다 — 서버가 못 풀어 주고 앱이 직접 열린 경우(옛 서비스워커)에 쓴다. 못 풀면 빈 값 */
export function unpackCard(code: string): { name: string; prayer: string } {
  try {
    const bin = atob(code.replace(/-/g, '+').replace(/_/g, '/'));
    const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
    const [n = '', ...rest] = new TextDecoder().decode(bytes).split('\n');
    return { name: n, prayer: rest.join('\n') };
  } catch {
    return { name: '', prayer: '' };
  }
}
