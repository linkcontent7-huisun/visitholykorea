import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  confirmedMass,
  massLine,
  stripMassParagraph,
} from '../supabase/functions/_shared/mass-context';

/**
 * 미카엘 미사 답 (사장님 2026-12-11): 외국어 질문이 소개글 속 옛 「▷ 미사 시간」 문단을 읽고
 * 한국어 질문과 다른 답을 하던 것. AI 자료에서 그 문단을 떼고 확인된 mass_times 만 쓴다.
 */
const MYEONGDONG_LIKE =
  '한국 천주교의 상징적인 주교좌 성당이다. 1898년 완공되었다.\n\n▷ 미사 시간(2025-11-30 기준, 변경될 수 있음) — 주일: 06:00, 07:00｜평일: 06:30｜문의: 02-774-1784';

describe('stripMassParagraph — 소개글의 옛 미사 문단 떼기', () => {
  it('「▷ 미사 시간」부터 끝까지 뗀다', () => {
    expect(stripMassParagraph(MYEONGDONG_LIKE)).toBe(
      '한국 천주교의 상징적인 주교좌 성당이다. 1898년 완공되었다.',
    );
  });
  it('문단이 없으면 그대로, 문단뿐이면 null', () => {
    expect(stripMassParagraph('소개만 있다.')).toBe('소개만 있다.');
    expect(stripMassParagraph('▷ 미사 시간(2025-11-30 기준) — 주일: 06:00')).toBeNull();
    expect(stripMassParagraph(null)).toBeNull();
  });
});

describe('massLine — 미사 시간은 확인된 칸만', () => {
  const base = {
    description: MYEONGDONG_LIKE,
    mass_times: '주일 10:00, 12:00',
    mass_times_checked_on: '2026-10-31',
    mass_times_confirmed: true,
  };
  it('확인된 값은 기준일과 함께 준다', () => {
    expect(confirmedMass(base)).toEqual({ text: '주일 10:00, 12:00', asOf: '2026년 10월 31일' });
    expect(massLine(base)).toContain('주일 10:00, 12:00');
    expect(massLine(base)).toContain('2026년 10월 31일');
  });
  it('확인 안 된 자동 수집값은 쓰지 않고, 옛 문단 시각도 새지 않는다', () => {
    const line = massLine({ ...base, mass_times_confirmed: false });
    expect(line).toContain('미사 시간 정보는 이 자료에 없음');
    expect(line).not.toContain('06:00');
    expect(line).not.toContain('10:00');
  });
});

describe('ai-guide 가 AI 자료에 소개글 원문을 그대로 넣지 않는다', () => {
  const src = readFileSync('supabase/functions/ai-guide/index.ts', 'utf8');
  it('소개 줄은 모두 stripMassParagraph 를 거친다', () => {
    expect(src).not.toMatch(/소개: \$\{s\.description/);
    expect(src.match(/소개: \$\{stripMassParagraph\(s\.description\)/g)?.length).toBe(2);
  });
  it('성지 자료 줄마다 확인된 미사 줄(massLine)을 붙인다', () => {
    expect(src.match(/massLine\(s\)/g)?.length).toBe(2);
  });
});
