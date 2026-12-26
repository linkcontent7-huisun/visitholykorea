// 성탄 카드 기도 봉투 (사장님 2026-12-27) — 12/23~26 성탄 카드로 보낸 기도 가운데 사장님이 고른 것만
// 명동·대흥동 3D 성당 앞 트리에 봉투로 걸고, 누르면 기도 글이 열린다. 2027-01-22(한국 시각) 하루가 끝나면 내린다.
// 보낸 사람 이름·링크 코드는 쓰지 않는다. 받는 분 이름은 DB 에 넣기 전에 첫 글자만 남기고 가렸다.
// 이 파일은 날짜 판단과 값 거르기만 한다(시험이 그대로 부를 수 있게 다른 모듈을 import 하지 않는다).

/** 이 시각부터는 봉투를 내린다 = 2027-01-23 00:00 한국 시각 */
export const XMAS_UNTIL = Date.parse('2027-01-23T00:00:00+09:00');
/** 트리에 걸 수 있는 봉투 수의 끝(가지 자리) */
export const XMAS_MAX = 120;

export interface XmasCard {
  id: number;
  body: string;
}

export const xmasVisible = (now = Date.now()) => now < XMAS_UNTIL;

/** 서버가 돌려준 값을 믿지 않고 거른다. 기간이 지났으면 서버가 무엇을 주든 빈 목록 */
export function cleanXmas(rows: unknown, now = Date.now()): XmasCard[] {
  if (!xmasVisible(now) || !Array.isArray(rows)) return [];
  const out: XmasCard[] = [];
  for (const r of rows) {
    const id = (r as { id?: unknown })?.id, body = (r as { body?: unknown })?.body;
    if (typeof id !== 'number' || typeof body !== 'string') continue;
    const t = body.trim();
    if (!t || t.length > 200) continue;
    out.push({ id, body: t });
    if (out.length >= XMAS_MAX) break;
  }
  return out;
}
