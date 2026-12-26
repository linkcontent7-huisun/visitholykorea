import { describe, expect, it } from 'vitest';
import { cardSeason, seoulDate } from './season';

const kst = (s: string) => new Date(`${s}+09:00`);

describe('계절 카드 날짜(한국 시각)', () => {
  it('2027 새해 카드는 12/27(KST)부터 — 사장님 «배포하면 바로»', () => {
    expect(cardSeason(kst('2026-12-26T23:59:59'))).toBe('christmas');
    expect(cardSeason(kst('2026-12-27T00:00:00'))).toBe('newyear');
    expect(cardSeason(kst('2027-01-01T00:00:00'))).toBe('newyear');
  });
  it('시작일 표가 없는 해는 12월 31일까지 성탄, 1월 1일부터 새해', () => {
    expect(cardSeason(kst('2027-12-31T23:59:59'))).toBe('christmas');
    expect(cardSeason(kst('2028-01-01T00:00:00'))).toBe('newyear');
  });
  it('해외 시계와 상관없이 한국 날짜로 바뀐다 — UTC 12/31 15:00 은 한국 1/1 0시', () => {
    expect(seoulDate(new Date('2026-12-31T15:00:00Z'))).toBe('2027-01-01');
    expect(cardSeason(new Date('2027-12-31T15:00:00Z'))).toBe('newyear');
    expect(cardSeason(new Date('2027-12-31T14:59:00Z'))).toBe('christmas');
  });
  it('2027 설 연휴(대체공휴일 2/9)까지 새해, 2/10 부터는 홈 입구를 내린다', () => {
    expect(cardSeason(kst('2027-02-09T23:00:00'))).toBe('newyear');
    expect(cardSeason(kst('2027-02-10T00:00:00'))).toBeNull();
  });
  it('설 날짜가 없는 해는 1월 31일까지만 새해', () => {
    expect(cardSeason(kst('2028-01-31T12:00:00'))).toBe('newyear');
    expect(cardSeason(kst('2028-02-01T12:00:00'))).toBeNull();
  });
  it('2027 년 12월은 다시 성탄', () => {
    expect(cardSeason(kst('2027-12-10T10:00:00'))).toBe('christmas');
  });
});
