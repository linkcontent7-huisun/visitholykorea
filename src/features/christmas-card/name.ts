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

export function cardUrl(name: string, from: string): string {
  const u = new URL('/christmas', window.location.origin);
  if (name && name !== DEFAULT_NAME) u.searchParams.set('n', name);
  u.searchParams.set('from', from);
  return u.toString();
}
