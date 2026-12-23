/**
 * 서버 함수용 사본 — `src/features/christmas-card/name.ts` 의 이름·기도 걸러내기와 같아야 한다.
 * (서버 함수는 `../src/…ts` 를 못 불러와 함수가 죽는다: 2026-12-22 미리보기 실측 500)
 */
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
export function cleanPrayer(raw: string | null | undefined): string {
  if (!raw) return '';
  const noCtl = Array.from(raw)
    .filter((c) => c.charCodeAt(0) >= 32)
    .join('');
  const t = noCtl
    .replace(/[<>`\\]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, PRAYER_MAX);
  const flat = t.toLowerCase().replace(/[\s._-]/g, '');
  return BLOCK.some((w) => flat.includes(w)) ? '' : t;
}

/** `/c/<코드>` 풀기 — 클라이언트 packCard 의 짝. 깨진 코드는 빈 이름·빈 기도로 읽는다. */
export function unpackCard(d: string | null | undefined): { name: string; prayer: string } {
  if (!d || d.length > 1200) return { name: '', prayer: '' };
  try {
    const text = Buffer.from(d.replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8');
    const i = text.indexOf('\n');
    return i < 0
      ? { name: text.slice(0, 40), prayer: '' }
      : { name: text.slice(0, i).slice(0, 40), prayer: text.slice(i + 1) };
  } catch {
    return { name: '', prayer: '' };
  }
}
