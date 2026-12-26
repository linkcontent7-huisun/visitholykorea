/**
 * 계절 카드 — 지금 홈 입구와 카드 화면이 «성탄»인지 «새해»인지 정한다 (2026-12-27 사장님: «1월부터는 새해카드로»).
 *
 * 날짜는 한국 시각(KST) 기준이다. 폰 시계가 아니라 «한국의 오늘»로 바꿔야 해외에서 연 사람도 같은 카드를 본다.
 * - 12월 1일 ~ 새해 카드 시작 전날: 성탄 카드
 * - 새해 카드 시작일 ~ 설 연휴 마지막 날: 새해 카드. 시작일은 보통 1월 1일인데,
 *   2027년 카드는 사장님 결정(2026-12-27 «배포하면 바로»)으로 12월 27일부터 — 배포하는 순간 바뀐다. (2027년 설날은 2월 7일, 연휴 2/6~2/8 + 대체공휴일 2/9 →
 *   근거 https://dallyeok.com/holiday/seollal/2027/ · https://kholidayz.com/year/2027/seollal )
 * - 그 밖: 홈 입구를 내린다(카드 화면 주소는 계속 열린다 — 이미 보낸 링크가 깨지지 않게).
 * 해마다 설 날짜가 바뀌므로 표에 없으면 1월 31일까지만 새해로 본다. 다음 해 설은 여기 한 줄을 더한다.
 */
export type CardSeason = 'christmas' | 'newyear';

/** 해마다 «새해 카드를 내리는 날의 다음 날 0시(KST)» 직전까지 = 설 연휴 마지막 날(대체공휴일 포함) */
export const NEW_YEAR_LAST_DAY: Record<number, string> = {
  2027: '2027-02-09',
};

/** 한국 날짜 'YYYY-MM-DD' */
export function seoulDate(now: Date = new Date()): string {
  // UTC+9 고정(한국은 서머타임이 없다)
  return new Date(now.getTime() + 9 * 3600_000).toISOString().slice(0, 10);
}

/** 해마다 새해 카드를 시작하는 날(KST). 표에 없으면 1월 1일. 키는 «새해»의 해. */
export const NEW_YEAR_FROM: Record<number, string> = {
  2027: '2026-12-27',
};

export function cardSeason(now: Date = new Date()): CardSeason | null {
  const day = seoulDate(now);
  const year = Number(day.slice(0, 4));
  const mmdd = day.slice(5);
  if (mmdd >= '12-01') {
    const from = NEW_YEAR_FROM[year + 1] ?? `${year + 1}-01-01`;
    return day >= from ? 'newyear' : 'christmas';
  }
  const last = NEW_YEAR_LAST_DAY[year] ?? `${year}-01-31`;
  if (day <= last) return 'newyear';
  return null;
}
